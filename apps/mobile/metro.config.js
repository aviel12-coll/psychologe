/**
 * Metro, taught about the monorepo.
 *
 * Without the watch folder it cannot see packages/engine at all, and without
 * the explicit nodeModulesPaths it resolves react twice — once from the app
 * and once from the root — which fails at runtime with a hooks error that
 * says nothing about the real cause.
 */
const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const projectRoot = __dirname;
const workspaceRoot = path.resolve(projectRoot, '../..');

const config = getDefaultConfig(projectRoot);

config.watchFolders = [workspaceRoot];
config.resolver.nodeModulesPaths = [
  path.resolve(projectRoot, 'node_modules'),
  path.resolve(workspaceRoot, 'node_modules'),
];
config.resolver.disableHierarchicalLookup = true;

module.exports = config;
