# Tanay Shah · [altoid0.com](https://altoid0.com)

Jekyll builds the writing index, articles, About and Links pages, and Atom feed. All layouts, styles and scripts live in this repository. GitHub Pages can build the site directly from the repository root.

## Write a post

Create a UTF-8 file in `_posts` named `YYYY-MM-DD-short-slug.md`. Use ASCII letters, digits and hyphens for the slug so Jekyll can include the file in the source viewer. Keep the filename stable after publishing, since it determines the URL.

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

![Description](/images/example.png)
````

- The date comes from the filename. `kind` defaults to `Blog` and accepts any label, including `Recap` and `Project`.
- Reuse tag spelling and capitalization across posts. Each tag opens a shareable filtered index.
- The template supplies the page title. Start sections with `##` and use `###` for subsections. The contents list uses the heading IDs Kramdown generates.
- Put unfinished articles in `_drafts` or set `published: false` to keep them out of the public build.
- Edit `about.md` and `links.md` for the other pages.

## Code blocks

Add a Kramdown attribute list directly below the closing fence. Each setting is optional. Use `data-file` for a filename, `.numbered` to start with line numbers visible, and `data-highlight` for individual lines or inclusive ranges. Counting starts at 1 and includes blank lines.

````markdown
```python
def greet(name):
    return f"Hi, {name}"

print(greet("Ada"))
```
{: .numbered data-file="hello.py" data-highlight="1-2,4"}

```diff
@@ -1 +1 @@
-print("Hello")
+print("Hello, world!")
```
{: data-file="hello.py"}
````

Readers can toggle numbers with the **#** button in the code toolbar. **Copy** preserves indentation and diff markers without copying the numbers.

## Reading and search

- Press **Ctrl+K** or **⌘K** or select the magnifying glass. Type a query, move with the arrow keys, and press Enter to open a result. Escape closes the palette. Jekyll builds `search.json` from published content and the browser loads it on first use.
- **View source** shows the post with its YAML front matter. Jekyll evaluates Liquid expressions when including this file, so prefer plain Markdown for links and images.
- Hover over a heading or focus its **#** link to copy the section URL. Touch screens show these links by default.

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
