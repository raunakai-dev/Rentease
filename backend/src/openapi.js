export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'RentEase 2.0 API',
    version: '2.0.0',
    description:
      'REST API for the RentEase 2.0 rental marketplace: listings, geospatial search, AI natural-language search, content-based recommendations, market analytics, ETL ingestion, real-time messaging, visit booking, notifications, and admin operations.',
  },
  servers: [
    { url: '/api', description: 'Current server' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
  },
  paths: {
    '/health': {
      get: { summary: 'API & database health check', responses: { 200: { description: 'OK' } } },
    },
    '/auth/signup': {
      post: { summary: 'Register tenant or landlord', responses: { 201: { description: 'Created' }, 409: { description: 'Email exists' } } },
    },
    '/auth/login': {
      post: { summary: 'Authenticate and receive JWT', responses: { 200: { description: 'OK' }, 401: { description: 'Invalid credentials' } } },
    },
    '/auth/me': {
      get: { summary: 'Get authenticated user profile', security: [{ bearerAuth: [] }], responses: { 200: { description: 'OK' } } },
    },
    '/listings': {
      get: { summary: 'Search listings with filters, pagination, map bounds, and radius', responses: { 200: { description: 'Paginated listings' } } },
      post: { summary: 'Create a native listing (landlord)', security: [{ bearerAuth: [] }], responses: { 201: { description: 'Created' } } },
    },
    '/listings/stats': {
      get: { summary: 'Real database counts by city, type, and source', responses: { 200: { description: 'OK' } } },
    },
    '/listings/compare': {
      get: { summary: 'Compare up to 4 listings by IDs (?ids=id1,id2)', responses: { 200: { description: 'OK' } } },
    },
    '/listings/{id}': {
      get: { summary: 'Get listing details, price intelligence, and similar listings', responses: { 200: { description: 'OK' }, 404: { description: 'Not found' } } },
      put: { summary: 'Update owned listing', security: [{ bearerAuth: [] }], responses: { 200: { description: 'Updated' } } },
      delete: { summary: 'Delete owned listing', security: [{ bearerAuth: [] }], responses: { 200: { description: 'Deleted' } } },
    },
    '/listings/{id}/save': {
      post: { summary: 'Toggle saved status', security: [{ bearerAuth: [] }], responses: { 200: { description: 'Toggled' } } },
    },
    '/listings/{id}/report': {
      post: { summary: 'Report a listing for moderation', responses: { 201: { description: 'Submitted' } } },
    },
    '/intelligence/ai-search': {
      post: { summary: 'Natural-language AI search with Zod validation and deterministic fallback', responses: { 200: { description: 'Parsed filters and matching listings' } } },
    },
    '/intelligence/recommendations': {
      get: { summary: 'Transparent content-based recommendations', responses: { 200: { description: 'Scored listings and reasons' } } },
    },
    '/intelligence/analytics/market': {
      get: { summary: 'Market analytics (excludes demo data unless includeDemo=true)', responses: { 200: { description: 'Aggregated analytics' } } },
    },
    '/intelligence/pois': {
      get: { summary: 'Cached nearby OpenStreetMap POIs (straight-line distance)', responses: { 200: { description: 'POIs or availability note' } } },
    },
    '/messages/conversations': {
      get: { summary: 'List user conversations', security: [{ bearerAuth: [] }], responses: { 200: { description: 'OK' } } },
      post: { summary: 'Start a conversation with a landlord', security: [{ bearerAuth: [] }], responses: { 201: { description: 'Created' } } },
    },
    '/visits': {
      get: { summary: 'List tenant/landlord visits', security: [{ bearerAuth: [] }], responses: { 200: { description: 'OK' } } },
      post: { summary: 'Schedule a visit for a native listing', security: [{ bearerAuth: [] }], responses: { 201: { description: 'Created' }, 409: { description: 'Slot conflict' } } },
    },
    '/visits/{id}/status': {
      patch: { summary: 'Confirm, reject, reschedule, cancel, or complete a visit', security: [{ bearerAuth: [] }], responses: { 200: { description: 'Updated' } } },
    },
    '/notifications': {
      get: { summary: 'Fetch notifications and unread count', security: [{ bearerAuth: [] }], responses: { 200: { description: 'OK' } } },
    },
    '/admin/stats': {
      get: { summary: 'Admin platform health and counts', security: [{ bearerAuth: [] }], responses: { 200: { description: 'OK' } } },
    },
    '/admin/ingestion/logs': {
      get: { summary: 'ETL ingestion logs and data quality metrics', security: [{ bearerAuth: [] }], responses: { 200: { description: 'OK' } } },
    },
    '/admin/ingestion/run': {
      post: { summary: 'Trigger manual ETL sync (demo/csv/json)', security: [{ bearerAuth: [] }], responses: { 201: { description: 'Log created' } } },
    },
  },
};
