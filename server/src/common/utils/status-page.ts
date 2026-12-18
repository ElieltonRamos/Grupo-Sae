export interface StatusData {
  database: boolean;
  version: string;
  uptime: string;
}

export function renderStatusPage({ database, version, uptime }: StatusData): string {
  const item = (label: string, ok: boolean) => `
        <div class="item">
          <span>${label}</span>
          <span class="badge ${ok ? 'ok' : 'fail'}"><i></i>${ok ? 'Online' : 'Offline'}</span>
        </div>`;

  return `<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta http-equiv="refresh" content="30">
  <meta name="robots" content="noindex, nofollow">
  <title>Grupo Sae</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      min-height: 100vh; display: grid; place-items: center; padding: 1rem;
      font-family: system-ui, -apple-system, 'Segoe UI', sans-serif; color: #e5e7eb;
      background: radial-gradient(circle at 20% 20%, #1e3a8a 0, transparent 45%),
                  radial-gradient(circle at 80% 80%, #4c1d95 0, transparent 45%), #0b1020;
    }
    .card {
      width: 100%; max-width: 380px; padding: 2rem; border-radius: 20px;
      background: rgba(255, 255, 255, .06); border: 1px solid rgba(255, 255, 255, .12);
      backdrop-filter: blur(14px); box-shadow: 0 20px 50px rgba(0, 0, 0, .35);
    }
    h1 { font-size: 1.5rem; font-weight: 700; color: #fff; }
    .sub { margin: .25rem 0 1.5rem; font-size: .875rem; color: #9ca3af; }
    .item {
      display: flex; justify-content: space-between; align-items: center;
      padding: .85rem 0; border-top: 1px solid rgba(255, 255, 255, .08);
    }
    .badge { display: inline-flex; align-items: center; gap: .5rem; font-weight: 600; font-size: .9rem; }
    .badge i { width: 10px; height: 10px; border-radius: 50%; background: currentColor; }
    .ok { color: #34d399; } .fail { color: #f87171; }
    .ok i { animation: pulse 2s infinite; }
    @keyframes pulse {
      0% { box-shadow: 0 0 0 0 rgba(52, 211, 153, .6); }
      70% { box-shadow: 0 0 0 8px rgba(52, 211, 153, 0); }
      100% { box-shadow: 0 0 0 0 rgba(52, 211, 153, 0); }
    }
    .meta { display: flex; justify-content: space-between; margin-top: 1rem; font-size: .8rem; color: #9ca3af; }
  </style>
</head>
<body>
  <main class="card">
    <h1>Grupo Sae</h1>
    <p class="sub">Servidor de licenciamento</p>
    <section>${item('API', true)}${item('Banco de dados', database)}
    </section>
    <div class="meta"><span>Versão ${version}</span><span>Ativo há ${uptime}</span></div>
  </main>
</body>
</html>`;
}
