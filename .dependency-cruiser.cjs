/** Enforces docs/module-conventions.md. */
/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'cross-module-via-public-api',
      comment: 'A module may use another module only through its public-api/.',
      severity: 'error',
      from: { path: '^src/modules/([^/]+)/' },
      to: {
        path: '^src/modules/([^/]+)/',
        pathNot: ['^src/modules/$1/', '^src/modules/[^/]+/public-api/'],
      },
    },
    {
      name: 'domain-is-pure',
      comment: 'domain/ may use only itself and shared/kernel, never Nest, Prisma or HTTP.',
      severity: 'error',
      from: { path: '^src/modules/[^/]+/domain/' },
      to: { pathNot: ['^src/modules/[^/]+/domain/', '^src/shared/kernel/'] },
    },
    {
      name: 'kernel-is-pure',
      severity: 'error',
      from: { path: '^src/shared/kernel/' },
      to: { pathNot: '^src/shared/kernel/' },
    },
    {
      name: 'application-depends-inward',
      comment:
        'application/ may use domain/, shared/kernel and another public-api/. Anything else goes ' +
        'through a port. @nestjs/common is allowed for @Injectable() and Logger only.',
      severity: 'error',
      from: { path: '^src/modules/[^/]+/application/' },
      to: {
        pathNot: [
          '^src/modules/[^/]+/(domain|application|public-api)/',
          '^src/shared/kernel/',
          '/node_modules/@nestjs/common/',
        ],
      },
    },
    {
      name: 'http-does-not-touch-infrastructure',
      comment: 'Controllers are adapters: call an action or a query instead.',
      severity: 'error',
      from: { path: '^src/modules/[^/]+/http/' },
      to: {
        path: ['^src/modules/[^/]+/infrastructure/', '^src/shared/database/', '^src/generated/'],
      },
    },
    {
      name: 'infrastructure-does-not-know-http',
      severity: 'error',
      from: { path: '^src/modules/[^/]+/infrastructure/' },
      to: { path: ['^src/modules/[^/]+/http/', '^src/shared/http/'] },
    },
    {
      name: 'shared-does-not-know-modules',
      severity: 'error',
      from: { path: '^src/shared/' },
      to: { path: '^src/modules/' },
    },
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: ['^src/generated/.+/internal/', '/tests/'] },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: {
      exportsFields: ['exports'],
      conditionNames: ['import', 'node', 'default', 'types'],
    },
  },
};
