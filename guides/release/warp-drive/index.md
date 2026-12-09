[WarpDrive](https://warp-drive.io/guides/) is the data library that new Ember apps include.
It makes requests, caches the responses, and gives your app reactive records.

WarpDrive used to be called EmberData.
You will still see that name in older guides and addons.

WarpDrive is a separate project. It is not part of Ember.
This section of the Guides teaches only the parts where Ember and WarpDrive meet:

- [Setting Up the Store](./setting-up-the-store/): reactivity, the `store` service, and the files of a WarpDrive app.
- [Requests in Routes](./requests-in-routes/): load data in a route's `model` method.
- [Requests in Components](./requests-in-components/): render a request in a template, and save changes from a component.

The WarpDrive concepts, such as schemas, builders, handlers, and the cache, have their own documentation at [warp-drive.io](https://warp-drive.io/guides/).
These guides link to it each time they use one of these concepts.

<div class="cta">
  <div class="cta-note">
    <div class="cta-note-body">
      <div class="cta-note-heading">Zoey says...</div>
      <div class="cta-note-message">
        Coming from EmberData models? WarpDrive schemas replace <code>Model</code> classes, and request handlers replace adapters and serializers. The <a href="https://warp-drive.io/guides/the-manual/misc/migrating/">WarpDrive migration guide</a> shows how to move an existing app step by step.
      </div>
    </div>
    <img src="/images/mascots/zoey.png" role="presentation" alt="">
  </div>
</div>

## The Packages

New Ember apps install these WarpDrive packages:

| Package | What it does |
| --- | --- |
| `@warp-drive/core` | The store, the request pipeline, and reactive records |
| `@warp-drive/json-api` | A cache that understands the [JSON:API](https://jsonapi.org) format |
| `@warp-drive/utilities` | General request builders and URL helpers |
| `@warp-drive/ember` | The connection between WarpDrive and Ember, and the `<Request>` component |

Only `@warp-drive/ember` knows about Ember.
The other packages work in any JavaScript app.
For this reason, the WarpDrive documentation often shows examples for other frameworks next to the Ember examples.

Everything else in these guides comes from Ember.
For example, `Route`, `service`, `@tracked`, and `Component` come from `ember-source` and `@glimmer/*` packages.

## Records and the `model` Method

A WarpDrive _record_ is an object for one piece of data from your server, such as one blog post.
Records are a different concept than the [`model`](../routing/specifying-a-routes-model/) method of a route, although the names are similar.
A route's `model` method often returns records, but it can return any value.

## Apps Without WarpDrive

You do not have to use WarpDrive.
Ember works with any type of back end: REST, JSON:API, GraphQL, or anything else.
To make a new app without WarpDrive, run:

```bash
ember new my-app --no-ember-data
```

The flag keeps the old name of the library.
Then load data with `fetch` or with another library, as shown in [Making API Requests](../in-depth-topics/making-api-requests/).

## Learning More

- The [WarpDrive guides](https://warp-drive.io/guides/) explain schemas, requests, builders, handlers, and caching.
- The [TodoMVC tutorial](https://canary.warp-drive.io/guides/tutorials/todomvc/) of the WarpDrive project builds the data layer of a small Ember app, step by step.
- [Key Terminology](https://warp-drive.io/guides/the-manual/caching/key-terms) defines the words that the WarpDrive documentation uses.
