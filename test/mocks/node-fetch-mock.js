// Mock for node-fetch to avoid ESM issues in Jest
// Jest does not support ESM in CommonJS mode

class MockResponse {
  constructor(body, init = {}) {
    this.body = body;
    this.ok = init.status >= 200 && init.status < 300;
    this.status = init.status || 200;
    this.statusText = init.statusText || 'OK';
    this.headers = new MockHeaders(init.headers || {});
  }

  async json() {
    return typeof this.body === 'string' ? JSON.parse(this.body) : this.body;
  }

  async text() {
    return typeof this.body === 'string' ? this.body : JSON.stringify(this.body);
  }

  async blob() {
    return new Blob([this.body]);
  }

  async buffer() {
    return Buffer.from(typeof this.body === 'string' ? this.body : JSON.stringify(this.body));
  }

  async arrayBuffer() {
    const text = await this.text();
    return new TextEncoder().encode(text);
  }

  clone() {
    return new MockResponse(this.body, {
      status: this.status,
      statusText: this.statusText,
      headers: this.headers
    });
  }
}

class MockHeaders {
  constructor(init = {}) {
    this._headers = new Map();
    for (const [key, value] of Object.entries(init)) {
      this._headers.set(key.toLowerCase(), value);
    }
  }

  get(name) {
    return this._headers.get(name.toLowerCase()) || null;
  }

  set(name, value) {
    this._headers.set(name.toLowerCase(), value);
  }

  has(name) {
    return this._headers.has(name.toLowerCase());
  }

  delete(name) {
    this._headers.delete(name.toLowerCase());
  }

  forEach(callback, thisArg) {
    for (const [name, value] of this._headers.entries()) {
      callback.call(thisArg, value, name, this);
    }
  }
}

class MockRequest {
  constructor(input, init = {}) {
    this.url = typeof input === 'string' ? input : input.url;
    this.method = init.method || 'GET';
    this.headers = new MockHeaders(init.headers);
    this.body = init.body || null;
  }
}

// Mock fetch function
async function fetch(input, init = {}) {
  const request = new MockRequest(input, init);

  // For testing purposes, return a resolved promise with mock response
  // This allows the code to run without actually calling external APIs
  return new MockResponse(
    { choices: [{ message: { content: 'Mock response for testing' } }] },
    { status: 200, statusText: 'OK' }
  );
}

fetch.Headers = MockHeaders;
fetch.Request = MockRequest;
fetch.Response = MockResponse;

module.exports = fetch;
