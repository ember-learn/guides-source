import Application from '@ember/application';
import Resolver from 'ember-resolver';
import loadInitializers from 'ember-load-initializers';
import config from 'ember-guides/config/environment';

/**
 * ember-data 4.12 loads @ember/string at runtime,
 * and only an app import puts it in the ember-auto-import bundle.
 */
import '@ember/string';

export default class App extends Application {
  modulePrefix = config.modulePrefix;
  podModulePrefix = config.podModulePrefix;
  Resolver = Resolver;
}

loadInitializers(App, config.modulePrefix);
