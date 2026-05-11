export async function fetchPage(url, options = {}) {
  return fetchText(url, {
    ...options,
    headers: {
      "accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
      ...options.headers
    }
  });
}

export async function fetchJson(url, options = {}) {
  const text = await fetchText(url, {
    ...options,
    headers: {
      "accept": "application/json",
      "content-type": options.body ? "application/json" : undefined,
      ...options.headers
    }
  });

  try {
    return JSON.parse(text);
  } catch {
    throw new Error(`La respuesta de ${url} no es JSON valido`);
  }
}

async function fetchText(url, options = {}) {
  const timeoutMs = options.timeoutMs ?? 15000;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method: options.method || "GET",
      body: options.body,
      signal: controller.signal,
      headers: {
        "accept-language": "es-CO,es;q=0.9,en;q=0.7",
        "user-agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/125 Safari/537.36",
        ...compactHeaders(options.headers)
      }
    });

    if (!response.ok) {
      const hint = response.status === 403
        ? " Posible bloqueo o falta de credenciales."
        : "";
      throw new Error(`HTTP ${response.status} consultando ${url}.${hint}`);
    }

    return await response.text();
  } catch (error) {
    const reason = error.name === "AbortError"
      ? `timeout de ${timeoutMs}ms`
      : error.message;

    throw new Error(`No se pudo consultar ${url}: ${reason}`);
  } finally {
    clearTimeout(timeout);
  }
}

function compactHeaders(headers = {}) {
  return Object.fromEntries(
    Object.entries(headers).filter(([, value]) => value !== undefined)
  );
}
