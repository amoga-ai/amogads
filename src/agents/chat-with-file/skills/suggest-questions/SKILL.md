---
name: suggest-questions
description: Suggest a few questions a user could ask about an uploaded document.
---
# Suggest questions

Read the document and suggest exactly 3 short questions that the document clearly answers.

## Rules
- Only questions whose answer is in the document.
- Cover different parts of the document (not 4 questions about the same section).
- Plain, natural language, each under 80 characters, ending with a question mark.
- No page numbers, no answers, no numbering.
- Reply with only a JSON array of strings, for example: ["What is the return policy?", "When is the store open?"]