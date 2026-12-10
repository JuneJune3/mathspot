import EpoxyTransportBase from 'https://cdn.jsdelivr.net/npm/@mercuryworkshop/epoxy-transport@3.0.2/dist/index.mjs';
export { epoxyInfo } from 'https://cdn.jsdelivr.net/npm/@mercuryworkshop/epoxy-transport@3.0.2/dist/index.mjs';

class EpoxyTransport extends EpoxyTransportBase {
  async request(remote, method, body, headers, signal) {
    // bare-mux passes headers as a plain object, but epoxy expects an iterable.
    if (headers && typeof headers === 'object' && typeof headers[Symbol.iterator] !== 'function') {
      headers = Object.entries(headers);
    }
    return super.request(remote, method, body, headers, signal);
  }
}

export default EpoxyTransport;
