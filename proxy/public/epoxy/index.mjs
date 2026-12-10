import EpoxyTransportBase from 'https://cdn.jsdelivr.net/npm/@mercuryworkshop/epoxy-transport@3.0.2/dist/index.mjs';
export { epoxyInfo } from 'https://cdn.jsdelivr.net/npm/@mercuryworkshop/epoxy-transport@3.0.2/dist/index.mjs';

class EpoxyTransport extends EpoxyTransportBase {
  async request(remote, method, body, headers, signal) {
    // bare-mux passes headers as a plain object, but epoxy expects an iterable.
    if (headers && typeof headers === 'object' && typeof headers[Symbol.iterator] !== 'function') {
      headers = Object.entries(headers);
    }

    // Follow redirects automatically (up to 20 hops).
    let resp = await super.request(remote, method, body, headers, signal);
    let redirectCount = 0;

    while (redirectCount < 20) {
      const status = resp.status ?? resp.statusCode;
      if (status !== 301 && status !== 302 && status !== 303 && status !== 307 && status !== 308) break;

      // Find the Location header in the response
      let location = null;
      const respHeaders = resp.rawHeaders ?? resp.headers;
      if (respHeaders) {
        // rawHeaders can be an object or entries
        if (typeof respHeaders.get === 'function') {
          location = respHeaders.get('location');
        } else if (Array.isArray(respHeaders)) {
          for (const [k, v] of respHeaders) {
            if (k.toLowerCase() === 'location') { location = v; break; }
          }
        } else if (typeof respHeaders === 'object') {
          for (const k of Object.keys(respHeaders)) {
            if (k.toLowerCase() === 'location') { location = respHeaders[k]; break; }
          }
        }
      }

      if (!location) break;

      // Resolve relative URLs against the current remote
      let redirectUrl;
      try {
        redirectUrl = new URL(location, remote.href || remote.toString()).href;
      } catch {
        break;
      }

      // For 301/302/303, switch to GET; for 307/308 preserve method
      const newMethod = (status === 307 || status === 308) ? method : 'GET';
      const newBody = (status === 307 || status === 308) ? body : undefined;

      // Create a new remote URL object
      let newRemote;
      try {
        newRemote = new URL(redirectUrl);
      } catch {
        break;
      }

      resp = await super.request(newRemote, newMethod, newBody, headers, signal);
      remote = newRemote;
      redirectCount++;
    }

    return resp;
  }
}

export default EpoxyTransport;
