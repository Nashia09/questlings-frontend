let authToken = null;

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
      .catch(() => ({}))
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
