import { EpoxyTransport as _EpoxyTransport } from 'https://cdn.jsdelivr.net/npm/@mercuryworkshop/epoxy-transport@3.0.2/dist/index.mjs';

class EpoxyTransport extends _EpoxyTransport {
  async request(remote, method, body, headers, signal) {
    // bare-mux passes headers as a plain object, but epoxy expects an iterable
    // (like Headers or an array of [key, value] pairs). Convert if needed.
    if (headers && typeof headers === 'object' && typeof headers[Symbol.iterator] !== 'function') {
      headers = Object.entries(headers);
    }
    return super.request(remote, method, body, headers, signal);
  }
}

export { EpoxyTransport };
