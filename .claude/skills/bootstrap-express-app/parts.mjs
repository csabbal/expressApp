/**
 * The optional parts of the template. A new app gets one only when it is chosen; otherwise none of its code, packages or settings.
 *
 * An entry, whose key is the name for --with:
 *
 *   kafka: {
 *       marker: 'KAFKA',                      lines and blocks marked with [KAFKA] belong to it
 *       description: 'reads Kafka messages',  one short line, shown when a name is unknown
 *       files: [/^src\/providers\/kafka\//],  every file that belongs only to it
 *       packages: ['kafkajs'],                dependencies and devDependencies that only it needs
 *       scripts: ['kafka:topics']             scripts of package.json that only it needs
 *   }
 */
export const PARTS = {}

/** Built like an optional part, but chosen with --login built-in or --login both */
export const BUILT_IN_LOGIN = {
    marker: 'BUILT-IN LOGIN',
    description: 'local and Google login with own users',
    files: [/^src\/builtInLogin\//, /^scripts\/seedAuth\.ts$/, /^data\/dump\/mongo-init-dump\/auth\//],
    packages: [
        'bcrypt', 'express-session', 'jsonwebtoken', 'passport-google-oauth20', 'passport-local',
        '@types/express-session', '@types/passport-google-oauth20', '@types/passport-local'
    ],
    scripts: ['seed:auth']
}
