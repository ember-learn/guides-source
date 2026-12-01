This page defines the words that the WarpDrive guides use.
Each definition links to the guide that teaches the concept.
The examples come from the blog app that these guides build.

### Base URL

The start of every request URL, such as `https://api.example.com/api/v1`.
It has a _host_ (`https://api.example.com`) and a _namespace_ (`api/v1`).
The general builders add the rest of the URL, such as `/posts/1`.
You set the base URL once with `setBuildURLConfig`.
See [Request Handlers](../request-handlers/#toc_configuring-urls).

### Builder

A function that returns a [request](#toc_request).
Your app has one builder for each request that it makes, such as `getPost(id)` or `createPost(attributes)`.
WarpDrive also has general builders, such as `findRecord` and `query`.
You use the general builders inside your own builders.
See [Finding Records](../finding-records/).

### Cache

The part of the store that keeps the responses and the records.
It keeps one copy of each record, by its type and ID.
New apps use `JSONAPICache`, which understands the [JSON:API](https://jsonapi.org) format.
See [Caching](../#toc_caching).

### Cache Key

The key that the cache uses for one record.
It combines the type and the ID of the record.
You get it with `recordIdentifierFor(record)` from `@warp-drive/core`.
Some APIs, such as the `records` option of an update request, take cache keys instead of records.

### Derived Field

A field that computes its value from other fields of the record, such as `fullName` from `firstName` and `lastName`.
The function that computes the value is a _derivation_.
See [Defining Schemas](../schemas/#toc_derived-fields).

### Document

The result of a request.
`store.request()` resolves to an object with a `content` property.
`content` is the document.
It holds the records in `content.data`.
It can also hold `content.meta` and `content.links` from the server.

The word _document_ also names the JSON that a JSON:API server sends.
See [Normalizing Responses](../normalizing-responses/#toc_jsonapi-documents).

### Editable Copy

A copy of a record that you can change.
Records from the server are immutable, so you call `checkout(record)` to get an editable copy.
You save the changes with a request.
See [Creating, Updating and Deleting](../creating-updating-and-deleting-records/#toc_updating-records).

### Field

One value in a schema, such as the `title` of a post.
Each field has a _kind_.
For example, `field` holds a plain value, `derived` computes a value, and `belongsTo` and `hasMany` point to other records.
See [Defining Schemas](../schemas/#toc_defining-fields).

### Handler

A function that runs for every request that the store makes.
A handler can change the request before it goes to the server, such as to add a header.
It can also change the response before it goes into the cache.
Handlers replace the adapters and serializers of EmberData.
See [Request Handlers](../request-handlers/).

### Query

A request for a list of records that match some conditions, such as all posts with a given tag.
The request has `op: 'query'`.
WarpDrive has a general `query` builder for this.
See [Finding Records](../finding-records/#toc_querying-for-multiple-records).

The `<Request>` component also has an argument named `@query`.
It takes any request object, not only a query for a list.

### Query Params

The part of a URL after the `?`, such as `?tag=ember`.
Builders make them with `buildQueryParams` from `@warp-drive/utilities`.
These are the query params of a request to your server.
They are different from the [query params of an Ember route](../../routing/query-params/), which are in the URL of your app.

### Reactive

Ember tracks a reactive value.
When the value changes, Ember updates every template that shows it.
Records, their fields, and documents are reactive.
See [WarpDrive and Ember](../warp-drive-and-ember/#toc_reactivity).

### Record

The object that your app reads for one piece of data, such as one post.
Each record has a type and an ID.
The store gives you the same record object each time you ask for the same type and ID.
Records from the server are immutable.
See [What are records?](../#toc_what-are-records).

### Request

An object that describes one call to the server, such as `{ url: '/posts/1', method: 'GET' }`.
It can also have `headers`, a `body`, an `op` that names the operation, and `cacheOptions`.
You pass it to `store.request()`.
See [The Path of a Request](../warp-drive-and-ember/#toc_the-path-of-a-request).

### Resource

The data of one thing on the server, such as one post, with its type and ID.
The cache stores resources.
A record is the reactive object that your app reads for a resource.

### Schema

A description of the fields of one type of record.
A schema is plain data, made with `withDefaults`.
You register each schema with the store.
See [Defining Schemas](../schemas/).

### Store

The service that your app uses to get and change data.
It makes requests, runs the handlers, and keeps the cache.
New apps include it in `app/services/store.js`.
See [The Store and a Single Source of Truth](../#toc_the-store-and-a-single-source-of-truth).

### Transformation

An object that converts the value of a field, such as a date string to a `Date` object.
See [Defining Schemas](../schemas/#toc_transformations).

## Learning More

The WarpDrive guides define more terms in [Key Terminology](https://warp-drive.io/guides/the-manual/caching/key-terms).
