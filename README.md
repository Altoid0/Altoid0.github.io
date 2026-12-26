# Tanay Shah · [altoid0.com](https://altoid0.com)

Jekyll builds the writing index, articles, About and Links pages, and Atom feed. All layouts, styles and scripts live in this repository. GitHub Pages can build the site directly from the repository root.

## Write a post

Create a UTF-8 file in `_posts` named `YYYY-MM-DD-short-slug.md`. Keep the filename stable after publishing, since it determines the URL.

````markdown
---
title: "My first post"
kind: Project
tags: [Python, tools]
---

An opening paragraph.

## How it works

Use a language name on fenced code blocks for highlighting.

```python
print("hello")
```

### Another detail

Add an image with Markdown.

![Description]({{ '/images/example.png' | relative_url }})
````

- The date comes from the filename. `kind` defaults to `Blog` and accepts any label, including `Recap` and `Project`.
- Reuse tag spelling and capitalization across posts. Each tag opens a shareable filtered index.
- The template supplies the page title. Start sections with `##` and use `###` for subsections. The contents list uses the heading IDs Kramdown generates.
- Put unfinished articles in `_drafts` or set `published: false` to keep them out of the public build.
- Edit `about.md` and `links.md` for the other pages.

## Local preview

Use Ruby 3.3 and Bundler. On Windows, use RubyInstaller with the Devkit so native gems can compile.

```sh
bundle install
bundle exec jekyll serve
```

Open [the local site](http://localhost:4000). Run `bundle exec jekyll build --strict_front_matter` to generate `_site`. The root `CNAME` keeps the custom domain.

## Appearance

- `assets/css/site.css` contains the palette, typography and responsive layouts.
- `assets/js/home.js` handles tag filtering, parallax and playback. `disk.js` renders the Wide disk animation in a worker over a pre-rendered glow. A matching still frame is shown while loading, for reduced motion, and when the browser cannot animate the canvas.
- `_includes/contents.html` builds the navigation at publish time. `assets/js/article.js` adds section tracking, the mobile menu and code copying. Articles load no animation assets.
