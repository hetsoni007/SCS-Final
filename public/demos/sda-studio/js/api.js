/* SDA Studio · HTTP client. Every call goes to this application's own API; errors carry the server's problem details. */
const api = {
  async call(method, path, body, options = {}) {
    let res;
    try {
      res = await fetch('api' + path, {
        method,
        headers: body === undefined ? {} : { 'content-type': 'application/json' },
        body: body === undefined ? undefined : JSON.stringify(body),
        keepalive: !!options.keepalive,
      });
    } catch (e) {
      const offline = new Error('The Studio server cannot be reached.');
      offline.status = 0;
      throw offline;
    }
    if (res.status === 204) return null;
    let data = null;
    try { data = await res.json(); } catch (e) { /* an empty or non-JSON body */ }
    if (!res.ok) {
      const failed = new Error((data && (data.detail || data.title)) || `The server answered ${res.status}.`);
      failed.status = res.status;
      failed.problem = data || {};
      throw failed;
    }
    return data;
  },
  get: path => api.call('GET', path),
  post: (path, body) => api.call('POST', path, body === undefined ? {} : body),
  patch: (path, body, options) => api.call('PATCH', path, body, options),
  del: path => api.call('DELETE', path),
};
