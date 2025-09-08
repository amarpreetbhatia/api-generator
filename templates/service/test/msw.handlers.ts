import { http, HttpResponse } from 'msw';

export const handlers = [
  // Example external API mock
  http.get('https://example.com/api/users', () => {
    return HttpResponse.json([{ id: '1', email: 'mock@example.com' }]);
  }),
];

