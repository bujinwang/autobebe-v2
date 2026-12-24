import swaggerJsdoc from 'swagger-jsdoc';

const options: swaggerJsdoc.Options = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'AutoBebe API Documentation',
      version: '1.0.0',
      description: 'Documentation for AutoBebe backend RESTful APIs',
    },
    servers: [
      {
        url: '/api',
        description: 'Development Server',
      },
    ],
    components: {
      securitySchemes: {
        bearerAuth: {
          type: 'http',
          scheme: 'bearer',
          bearerFormat: 'JWT',
        },
      },
    },
    security: [
      {
        bearerAuth: [],
      },
    ],
  },
  apis: ['./src/routes/*.ts', './src/models/*.ts'],
};

const swaggerSpec = swaggerJsdoc(options) as {
  paths?: Record<string, unknown>;
  [key: string]: unknown;
};

// The /users router is not mounted in app.ts, so drop its stale paths.
if (swaggerSpec.paths) {
  swaggerSpec.paths = Object.fromEntries(
    Object.entries(swaggerSpec.paths).filter(([path]) => !path.startsWith('/users'))
  );
}

export default swaggerSpec; 