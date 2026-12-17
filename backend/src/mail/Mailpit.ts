export interface Mailer {
  sendVerification(email: string, token: string): Promise<void>;
}

export class Mailpit implements Mailer {
  constructor(private readonly endpoint: string, private readonly appUrl: string) {}

  async sendVerification(email: string, token: string): Promise<void> {
    const link = new URL('/confirmar-email', this.appUrl);
    link.hash = token;
    const subject = 'Confirme seu e-mail no PokeBox';
    const note = 'O link vale por 24 horas. Se você não criou esta conta, ignore esta mensagem.';
    const response = await fetch(new URL('/api/v1/send', this.endpoint), {
      method: 'POST',
      signal: AbortSignal.timeout(4000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        From: { Name: 'PokeBox', Email: 'conta@pokebox.test' },
        To: [{ Email: email }],
        Subject: subject,
        Text: `${subject}\n\n${link.href}\n\n${note}`,
        HTML: `<div lang="pt-BR" style="font:16px/1.6 Arial,sans-serif;max-width:500px;margin:auto;color:#1d352b">
          <div style="background:#1d352b;color:white;border-radius:16px 16px 0 0;padding:24px;font-size:26px"><b>Poke<span style="color:#e8b230">Box</span></b></div>
          <div style="padding:24px;border:1px solid #d2ddd6;border-radius:0 0 16px 16px">
          <h1 style="font-size:24px;margin:0">Confirme seu e-mail</h1>
          <p>Boas-vindas ao PokeBox! Abra o link e confirme que este endereço é seu.</p>
          <a href="${link.href}" style="display:inline-block;background:#e8b230;color:#17251c;padding:12px 20px;border-radius:9px;text-decoration:none;font-weight:bold">Confirmar meu e-mail</a>
          <p style="color:#526258;font-size:14px">${note}</p></div></div>`,
      }),
    });
    if (!response.ok) throw new Error('Falha no envio local.');
  }
}
