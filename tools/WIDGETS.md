# Blog interactives

Paste these blocks into a post body. Each one is styled by `assets/ui/learn.css` and runs from `assets/ui/learn.js`, which every post made with `tools/new-post.py` already loads. Each block reads its content from the JSON inside it, so change the JSON to reuse it with new examples. Use at most two per post, and only where trying something teaches more than reading it.

Text inside JSON is plain text, not HTML. Use curly quotes (’ “ ”) in copy so no escaping is needed.

## Check-it sorter

The reader marks each line with one of two labels, then reveals the answers and why. Good for "what would you check?", "safe to paste?" and "fair housing OK?".

```html
<div class="lr ck" data-checkit>
<script type="application/json">{"labels": ["Fine", "Check it"], "lines": [["A line of text", false, "Why it is fine"], ["Another line", true, "Why it needs checking"]], "summary": "You got {right} of {total}. One more sentence on the lesson."}</script>
<p class="lr__hint">Mark each line, then show the answers.</p>
<ol class="ck__list"></ol>
<p class="ck__score" aria-live="polite" hidden></p>
<div class="lr__foot"><button class="btn btn--secondary btn--sm" type="button" data-ck-show>Show answers</button></div>
</div>
```

`true` means the second label is the right answer.

## Before / after

Tabs that switch between prompts and the answer each one gets. Two or three tabs.

```html
<div class="lr cp" data-compare>
<script type="application/json">{"tabs": [{"label": "Vague prompt", "prompt": "…", "answer": "…"}, {"label": "Detailed prompt", "prompt": "…", "answer": "…", "note": "Optional line under it."}]}</script>
<div class="cp__tabs" role="tablist"></div>
<div class="cp__body"></div>
</div>
```

## Fill-in prompt

The reader fills in the blanks and the prompt updates as they type, with a Copy button. `{id}` in the template is replaced with that field. `"long": true` makes the field full width with several lines.

```html
<div class="lr fl" data-fill>
<script type="application/json">{"fields": [{"id": "beds", "label": "Beds and baths", "placeholder": "3 bed, 2 bath"}, {"id": "notes", "label": "Features", "placeholder": "…", "long": true}], "template": "Write … {beds} … {notes}"}</script>
<p class="lr__hint">Fill in your details. The prompt updates as you type.</p>
<form class="fl__fields" onsubmit="return false"></form>
<p class="fl__out"></p>
<div class="lr__foot"><button class="btn btn--primary btn--sm" type="button" data-fl-copy>Copy prompt</button></div>
</div>
```

## Step-through

Numbered steps the reader clicks through, one explanation at a time. Good for "how it works" flows. Three to six steps, each with a short title.

```html
<div class="lr st" data-steps>
<script type="application/json">{"steps": [{"title": "Short title", "text": "One or two sentences."}]}</script>
<div class="st__rail"></div>
<div class="st__panel" aria-live="polite"></div>
<div class="lr__foot"><button class="lr__btn" type="button" data-st-back>Back</button><button class="btn btn--secondary btn--sm" type="button" data-st-next>Next step</button></div>
</div>
```

## Picker

A few multiple-choice questions. Each answer adds points to the results, and the one with the most points is shown once every question is answered.

```html
<div class="lr pk" data-picker>
<script type="application/json">{"questions": [{"q": "Question?", "options": [{"label": "Answer", "add": {"a": 2}}, {"label": "Other", "add": {"b": 2}}]}], "results": {"a": {"title": "…", "text": "…"}, "b": {"title": "…", "text": "…"}}}</script>
<div class="pk__qs"></div>
<div class="pk__result" aria-live="polite" hidden></div>
</div>
```

## Phrase scanner

The reader pastes text and phrases from the list are highlighted, each with its reason. `"level": "warn"` is red, `"tip"` is yellow. Matching ignores case and works on whole words.

```html
<div class="lr sc" data-scan>
<script type="application/json">{"sample": "Text shown at first", "clean": "Message when nothing is flagged.", "rules": [{"match": ["phrase one", "phrase two"], "why": "Reason.", "level": "warn"}]}</script>
<p class="lr__hint">Paste your text, or edit the example.</p>
<textarea rows="5" aria-label="Text to check"></textarea>
<p class="sc__out" aria-live="polite"></p>
<ul class="sc__list"></ul>
</div>
```

## Token splitter

Only for posts about tokens or context windows. No JSON. `data-window` sets the context window size used in the stats.

```html
<div class="lr tk" data-tokens data-window="200000">
<p class="lr__hint">Type or paste anything. Each colour is one token.</p>
<textarea rows="3" aria-label="Text to split into tokens">Your sample text here.</textarea>
<div class="tk__out" aria-hidden="true"></div>
<div class="tk__stats" aria-live="polite"></div>
</div>
```

## Next-word picker

Only on "What is an LLM?". Its example is set in `learn.js`.

## Video

`tools/new-post.py` adds the video slot right after the lead paragraph when `meta.json` has a `video`. Until there is a video, it shows "Video coming soon". To show a video, put its YouTube ID in `data-video`:

```html
<figure class="vid" data-video="dQw4w9WgXcQ">
```

The thumbnail loads from YouTube, and the player loads only when someone clicks play.

## Prompt blocks

Every `<pre>` in a post gets a Copy button automatically.
