import { chromium, type Browser, type Page } from "playwright";

export interface PublicacionProcesal {
  radicado: string;
  tipoProceso: string;
  juzgado: string;
  actor: string;
  demandado: string;
  estado: string;
  fechaPublicacion: string;
  detalle: string;
  urlDocumento?: string;
}

export interface ScrapingPublicacionesResult {
  publicaciones: PublicacionProcesal[];
  errores: string[];
}

const BASE_URL = "https://publicaciones.procesosjudiciales.ramajudicial.gov.co";

async function waitForSelectorSafe(page: Page, selector: string, timeout = 30000) {
  try {
    await page.waitForSelector(selector, { timeout });
    return true;
  } catch {
    return false;
  }
}

async function extraerPublicaciones(page: Page): Promise<PublicacionProcesal[]> {
  const datos = await page.$$eval("table tbody tr, .publicacion-row, .resultado-item", (rows) =>
    rows.map((row) => {
      const celdas = row.querySelectorAll("td, .celda");
      const textos = Array.from(celdas).map((c) => c.textContent?.trim() || "");
      const enlace = row.querySelector("a")?.href;
      return { textos, enlace };
    })
  );

  return datos
    .map(({ textos, enlace }) => ({
      radicado: textos[0] || "",
      tipoProceso: textos[1] || "",
      juzgado: textos[2] || "",
      actor: textos[3] || "",
      demandado: textos[4] || "",
      estado: textos[5] || "",
      fechaPublicacion: textos[6] || "",
      detalle: textos[7] || textos.join(" | "),
      urlDocumento: enlace,
    }))
    .filter((p) => p.radicado);
}

export async function scrapePublicacionesProcesales(
  radicados: string[]
): Promise<ScrapingPublicacionesResult> {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    userAgent:
      "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36",
  });
  const page = await context.newPage();

  const resultado: ScrapingPublicacionesResult = { publicaciones: [], errores: [] };

  try {
    await page.goto(BASE_URL, { waitUntil: "networkidle", timeout: 60000 });

    await waitForSelectorSafe(page, 'input[type="search"], input[name*="radicado"], #buscador', 10000);

    for (const radicado of radicados) {
      try {
        const inputSelector = 'input[type="search"], input[name*="radicado"], #buscador';
        await page.fill(inputSelector, radicado);
        await page.keyboard.press("Enter");
        await page.waitForLoadState("networkidle", { timeout: 30000 });

        const hayResultados = await waitForSelectorSafe(page, "table tbody tr, .publicacion-row, .resultado-item", 10000);

        if (hayResultados) {
          const pubs = await extraerPublicaciones(page);
          resultado.publicaciones.push(...pubs);
        } else {
          resultado.errores.push(`Radicado ${radicado}: Sin publicaciones`);
        }

        await page.goto(BASE_URL, { waitUntil: "networkidle", timeout: 30000 });
        await waitForSelectorSafe(page, inputSelector, 5000);
      } catch (error) {
        resultado.errores.push(`Radicado ${radicado}: ${error instanceof Error ? error.message : "Error"}`);
        try {
          await page.goto(BASE_URL, { waitUntil: "networkidle", timeout: 30000 });
        } catch {
          // Ignorar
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

export async function buscarPorFecha(
  fechaInicio: string,
  fechaFin: string
): Promise<ScrapingPublicacionesResult> {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext();
  const page = await context.newPage();

  const resultado: ScrapingPublicacionesResult = { publicaciones: [], errores: [] };

  try {
    await page.goto(BASE_URL, { waitUntil: "networkidle", timeout: 60000 });
    await waitForSelectorSafe(page, 'input[type="date"], input[name*="fecha"]', 10000);

    const fechaInputs = await page.$$('input[type="date"], input[name*="fecha"]');
    if (fechaInputs.length >= 2) {
      await fechaInputs[0].fill(fechaInicio);
      await fechaInputs[1].fill(fechaFin);
      await page.keyboard.press("Enter");
      await page.waitForLoadState("networkidle", { timeout: 30000 });

      const hayResultados = await waitForSelectorSafe(page, "table tbody tr, .publicacion-row", 15000);
      if (hayResultados) {
        resultado.publicaciones = await extraerPublicaciones(page);
      }
    }
  } catch (error) {
    resultado.errores.push(`Error búsqueda por fecha: ${error instanceof Error ? error.message : "Error"}`);
  } finally {
    await browser.close();
  }

  return resultado;
}