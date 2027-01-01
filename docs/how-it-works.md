# How the app understands and suggests

Everything below runs on the phone. The app has no server and uses no language model.

## From speech to fields

1. The phone's or browser's own recogniser turns speech into text. It may send the sound to its maker, so
   the app asks first. The text can also be written.
2. [`interpret.ts`](../src/core/interpret.ts) turns the text into the fields of the screen with rules.
3. The app shows the filled fields and asks whether they are right. Nothing goes on without a yes.

The rules ignore words they do not know, unless a word can turn the meaning around ("not", "than",
"before") or is about the fit. Then they fill in only what is certain and say so.

### How well it works

Measured on 1 January 2027 with two sets of 120 invented sentences. Each was written without seeing the
rules, and was read once before anything was changed because of it.

| Reader                                               | First set | Second set |
| ---------------------------------------------------- | --------- | ---------- |
| Rules only                                           | 64        | 65         |
| A small language model only (Claude Haiku)           | 119       | -          |
| Rules first, and the model when the rules are unsure | 112       | -          |

In the second set, which the present rules read, they asked one more question for 6 sentences, left 47
unread and got 2 wrong. For 10 of the unread ones that was the right thing to do. They do worst with
corrections ("no sorry, the Derby"), comparisons and figures of speech, and with makers they do not know.

Read the numbers with care. Claude wrote both the sentences and the right answers, and the model read all
the sentences at once, so its result is an upper limit. The sentences are text, so the mistakes of a
speech recogniser are not included. The first set is now test data in
`src/core/__tests__/sentences.json`, and the rules have been adjusted with it, so a new measurement needs
new sentences.

## From fields to suggestions

[`recommend.ts`](../src/core/recommend.ts) decides with rules only:

1. Leave out shoes for another purpose, shoes that are not delivered to the country, and shoes the user
   has turned down.
2. Choose the size. The best evidence is a pair on the same last that fits. After that come the length of
   the longer foot with the maker's advice, the length alone, and a pair on another last.
3. Leave out shoes whose size is not in stock or whose last has the wrong width.
4. Put the rest in order: first how sure the size and width are, then what the user has turned down before.
   One rejection changes little, and the same reason twice changes a lot.

The reasons on the screen come from the same facts as the order. A language model is not used here on
purpose: it could invent a fact about a shoe, and its order could not be explained or tested.
