import nodemailer from "nodemailer";

interface EmailConfig {
  host: string;
  port: number;
  user: string;
  pass: string;
  from: string;
}

let transporter: nodemailer.Transporter | null = null;

function getTransporter(): nodemailer.Transporter {
  if (!transporter) {
    const config: EmailConfig = {
      host: process.env.EMAIL_HOST || "smtp.gmail.com",
      port: parseInt(process.env.EMAIL_PORT || "587"),
      user: process.env.EMAIL_USER || "",
      pass: process.env.EMAIL_PASS || "",
      from: process.env.EMAIL_FROM || "Gestor Procesos <noreply@gestorprocesos.local>",
    };

    if (!config.user || !config.pass) {
      throw new Error("Credenciales de email no configuradas (EMAIL_USER, EMAIL_PASS)");
    }

    transporter = nodemailer.createTransport({
      host: config.host,
      port: config.port,
      secure: config.port === 465,
      auth: {
        user: config.user,
        pass: config.pass,
      },
    });
  }
  return transporter;
}

export async function enviarEmail(
  to: string,
  subject: string,
  html: string,
  text?: string
): Promise<boolean> {
  try {
    const transporter = getTransporter();
    const config: EmailConfig = {
      host: process.env.EMAIL_HOST || "smtp.gmail.com",
      port: parseInt(process.env.EMAIL_PORT || "587"),
      user: process.env.EMAIL_USER || "",
      pass: process.env.EMAIL_PASS || "",
      from: process.env.EMAIL_FROM || "Gestor Procesos <noreply@gestorprocesos.local>",
    };

    await transporter.sendMail({
      from: config.from,
      to,
      subject,
      html,
      text: text || html.replace(/<[^>]*>/g, ""),
    });

    return true;
  } catch (error) {
    console.error("Error enviando email:", error);
    return false;
  }
}

export async function enviarAlertaProceso(
  email: string,
  radicado: string,
  estadoAnterior: string,
  estadoNuevo: string,
  detalle: string,
  juzgado: string,
  tipoProceso: string,
  actor: string,
  demandado: string
): Promise<boolean> {
  const subject = `⚖️ Novedad en proceso ${radicado}: ${estadoAnterior} → ${estadoNuevo}`;

  const html = `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; padding: 20px; }
        .header { background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%); color: white; padding: 30px; border-radius: 12px 12px 0 0; text-align: center; }
        .content { background: #f8fafc; padding: 30px; border-radius: 0 0 12px 12px; }
        .card { background: white; border-radius: 8px; padding: 20px; margin: 16px 0; box-shadow: 0 1px 3px rgba(0,0,0,0.1); }
        .label { font-weight: 600; color: #64748b; font-size: 14px; text-transform: uppercase; letter-spacing: 0.5px; }
        .value { font-size: 16px; color: #1e293b; margin-top: 4px; }
        .estado-cambio { display: flex; align-items: center; gap: 12px; margin: 16px 0; padding: 16px; background: #fef3c7; border-radius: 8px; border-left: 4px solid #f59e0b; }
        .estado-anterior { color: #ef4444; }
        .estado-nuevo { color: #22c55e; font-weight: 600; }
        .footer { text-align: center; color: #94a3b8; font-size: 12px; margin-top: 24px; }
      </style>
    </head>
    <body>
      <div class="header">
        <h1 style="margin: 0; font-size: 24px;">⚖️ Gestor Procesos Judiciales</h1>
        <p style="margin: 8px 0 0; opacity: 0.9;">Novedad detectada en proceso seguido</p>
      </div>
      <div class="content">
        <div class="card">
          <div class="label">Radicado</div>
          <div class="value">${radicado}</div>
        </div>
        <div class="card">
          <div class="label">Juzgado</div>
          <div class="value">${juzgado}</div>
        </div>
        <div class="card">
          <div class="label">Tipo de Proceso</div>
          <div class="value">${tipoProceso}</div>
        </div>
        <div class="card">
          <div class="label">Partes</div>
          <div class="value">${actor} <span style="color: #94a3b8;">vs</span> ${demandado}</div>
        </div>
        <div class="estado-cambio">
          <span class="label" style="margin: 0;">Cambio de Estado</span>
          <span class="estado-anterior">${estadoAnterior}</span>
          <span style="color: #94a3b8;">→</span>
          <span class="estado-nuevo">${estadoNuevo}</span>
        </div>
        <div class="card">
          <div class="label">Detalle</div>
          <div class="value" style="white-space: pre-wrap;">${detalle}</div>
        </div>
        <div class="footer">
          <p>Este es un mensaje automático del sistema de seguimiento de procesos judiciales.</p>
          <p>Para dejar de recibir notificaciones, configure sus preferencias en la aplicación.</p>
        </div>
      </div>
    </body>
    </html>
  `;

  return enviarEmail(email, subject, html);
}

export async function verificarConexionEmail(): Promise<boolean> {
  try {
    const transporter = getTransporter();
    await transporter.verify();
    return true;
  } catch {
    return false;
  }
}