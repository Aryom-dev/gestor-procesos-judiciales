import { chromium, type Browser, type Page } from "playwright";

export interface ProcesoConsultaUnificada {
  radicado: string;
  tipoProceso: string;
  juzgado: string;
  actor: string;
  demandado: string;
  estado: string;
  ultimaActividad: string;
  urlDetalle: string;
}

export interface ScrapingResult {
  procesos: ProcesoConsultaUnificada[];
  errores: string[];
}

const BASE_URL = "https://consulta.procesosjudiciales.ramajudicial.gov.co";

async function waitForSelectorSafe(page: Page, selector: string, timeout = 30000) {
  try {
    await page.waitForSelector(selector, { timeout });
    return true;
  } catch {
    return false;
  }
}

async function extraerDatosTabla(page: Page): Promise<ProcesoConsultaUnificada[]> {
  const filas = await page.$$eval("table tbody tr", (rows) =>
    rows.map((row) => {
      const celdas = row.querySelectorAll("td");
      return Array.from(celdas).map((c) => c.textContent?.trim() || "");
    })
  );

  return filas.map((fila) => ({
    radicado: fila[0] || "",
    tipoProceso: fila[1] || "",
    juzgado: fila[2] || "",
    actor: fila[3] || "",
    demandado: fila[4] || "",
    estado: fila[5] || "",
    ultimaActividad: fila[6] || "",
    urlDetalle: fila[7] || "",
  })).filter((p) => p.radicado);
}

export async function scrapeConsultaUnificada(
  radicados: string[]
): Promise<ScrapingResult> {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  });
  const page = await context.newPage();

  const resultado: ScrapingResult = { procesos: [], errores: [] };

  try {
    await page.goto(BASE_URL, { waitUntil: "networkidle", timeout: 60000 });

    await waitForSelectorSafe(page, 'input[name="radicado"], input[id*="radicado"], #radicado', 10000);

    for (const radicado of radicados) {
      try {
        const inputSelector = 'input[name="radicado"], input[id*="radicado"], #radicado';
        await page.fill(inputSelector, radicado);
        await page.keyboard.press("Enter");
        await page.waitForLoadState("networkidle", { timeout: 30000 });

        const hayResultados = await waitForSelectorSafe(page, "table tbody tr", 10000);

        if (hayResultados) {
          const procesos = await extraerDatosTabla(page);
          resultado.procesos.push(...procesos);
        } else {
          resultado.errores.push(`Radicado ${radicado}: No se encontraron resultados`);
        }

        await page.goto(BASE_URL, { waitUntil: "networkidle", timeout: 30000 });
        await waitForSelectorSafe(page, inputSelector, 5000);
      } catch (error) {
        resultado.errores.push(`Radicado ${radicado}: ${error instanceof Error ? error.message : "Error desconocido"}`);
        try {
          await page.goto(BASE_URL, { waitUntil: "networkidle", timeout: 30000 });
        } catch {
          // Ignorar error de navegación
        }
      }
    }
  } catch (error) {
    resultado.errores.push(`Error general: ${error instanceof Error ? error.message : "Error desconocido"}`);
  } finally {
    await browser.close();
  }

  return resultado;
}

export async function scrapeUnSoloProceso(
  radicado: string
): Promise<ProcesoConsultaUnificada | null> {
  const resultado = await scrapeConsultaUnificada([radicado]);
  return resultado.procesos[0] || null;
}