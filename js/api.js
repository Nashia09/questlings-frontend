// A small wrapper around fetch() so every request to the API works the same way:
// - sends and receives JSON
// - returns a promise of the parsed response body
// - rejects the promise when the server answers with an error status (fetch alone doesn't)
// - sends the parent's login token, once they've signed in

let authToken = null; // set by the root app (signIn / signOut in app.js)

function setAuthToken(token) {
  authToken = token;
}

function apiRequest(path, method = 'GET', body) {
  const options = { method, headers: {} };
  if (authToken) options.headers.Authorization = `Bearer ${authToken}`;

  if (body !== undefined) {
    options.headers['Content-Type'] = 'application/json';
    options.body = JSON.stringify(body);
  }

  return fetch(API_URL + path, options).then((response) =>
    response
      .json()
      .catch(() => ({})) // some responses (e.g. 204) have no JSON body
      .then((data) => {
        if (!response.ok) {
          const error = new Error(data.error || `Request failed with status ${response.status}`);
          error.status = response.status;
          error.details = data.details;
          throw error;
        }
        return data;
      }),
  );
}
