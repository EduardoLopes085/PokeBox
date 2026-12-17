export interface Mailer {
  sendVerification(email: string, token: string): Promise<void>;
  sendReset(email: string, token: string): Promise<void>;
  sendPasswordChanged(email: string): Promise<void>;
}

type Action = { path: string; token: string; label: string };

export class Mailpit implements Mailer {
  constructor(private readonly endpoint: string, private readonly appUrl: string) {}

  sendVerification(email: string, token: string) {
    return this.send(email, 'Confirme seu e-mail no PokeBox',
      'Boas-vindas ao PokeBox! Abra o link e confirme que este endereço é seu.',
      'O link vale por 24 horas. Se você não criou esta conta, ignore esta mensagem.',
      { path: '/confirmar-email', token, label: 'Confirmar meu e-mail' });
  }

  sendReset(email: string, token: string) {
    return this.send(email, 'Redefina sua senha do PokeBox',
      'Recebemos um pedido para redefinir sua senha. Você tem 15 minutos para escolher uma nova.',
      'O link só pode ser usado uma vez. Se você não fez o pedido, ignore esta mensagem. Sua senha continua igual.',
      { path: '/redefinir-senha', token, label: 'Escolher nova senha' });
  }

  sendPasswordChanged(email: string) {
    return this.send(email, 'Sua senha do PokeBox foi alterada',
      'As sessões anteriores foram encerradas. Use sua nova senha para entrar novamente.',
      'Se você não fez essa alteração, acesse o PokeBox e solicite a recuperação de senha agora.');
  }

  private async send(email: string, subject: string, intro: string, note: string, action?: Action) {
    const link = action && new URL(action.path, this.appUrl);
    if (link && action) link.hash = action.token;
    const response = await fetch(new URL('/api/v1/send', this.endpoint), {
      method: 'POST',
      signal: AbortSignal.timeout(4000),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        From: { Name: 'PokeBox', Email: 'conta@pokebox.test' },
        To: [{ Email: email }],
        Subject: subject,
        Text: [subject, intro, link?.href, note].filter(Boolean).join('\n\n'),
        HTML: `<div lang="pt-BR" style="font:16px/1.6 Arial,sans-serif;max-width:500px;margin:auto;color:#1d352b">
          <div style="background:#1d352b;color:white;border-radius:16px 16px 0 0;padding:24px;font-size:26px"><b>Poke<span style="color:#e8b230">Box</span></b></div>
          <div style="padding:24px;border:1px solid #d2ddd6;border-radius:0 0 16px 16px">
          <h1 style="font-size:24px;line-height:1.2;margin:0">${subject}</h1>
          <p>${intro}</p>
          ${link && action ? `<a href="${link.href}" style="display:inline-block;background:#e8b230;color:#17251c;padding:12px 20px;border-radius:9px;text-decoration:none;font-weight:bold">${action.label}</a>` : ''}
          <p style="color:#526258;font-size:14px">${note}</p></div></div>`,
      }),
    });
    if (!response.ok) throw new Error('Falha no envio local.');
  }
}
