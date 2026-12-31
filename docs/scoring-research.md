# Scoring, and what to feed back

Research for one decision: what this game should show a player when a run
ends, now that the product is a training tool rather than a story. Research
and writing only. No application code was changed by the session that wrote
this.

The question behind the brief was: *how is helping skill actually measured,
and what kind of feedback actually makes someone better at it.* Those turn
out to be two different literatures with two different answers, and the
second one is the one that should decide the design.

The constraint this has to live inside is the header of
`packages/engine/src/engine/review.ts`: no score, not aggregated, not
normalized, not out of anything, and counts of moves the player made are the
one number permitted because they are game mechanics rather than clinical
claims. Section 5 of this document reports something that was not expected:
the educational literature supports that rule more strongly than the honesty
argument the header makes for it, and by the same evidence the tally the
screen already shows may be the weakest thing on it.

---

## 0. How to read the labels

This document reuses the two-axis convention established in
[`docs/coaching/research.md`](coaching/research.md) §0, because that is the
house standard for research documents here and because the brief asked for
exactly what it encodes.

**Axis one, the state of the source**, on every reference:

| | meaning |
|---|---|
| ✅ | I opened the document itself in this session, with a link |
| ⚠️ | consistent secondary description, primary source not opened |
| ❌ | searched and could not reach it; the search terms are named |

**Axis two, what a claim rests on**, on every measure or recommendation:

| | meaning |
|---|---|
| `[EMP]` | published finding, with a reference |
| `[ADAPTED]` | taken from a known instrument and changed to fit |
| `[THEORY]` | follows from theory, not measured directly |
| `[GAME]` | a game design decision of mine. Needs validation |

A ✅ source does not make a claim `[EMP]`. The inherited-source rule from
that document applies here too: when a ✅ document reports a figure from
another study, the figure inherits ⚠️.

**Copyright.** No instrument item is reproduced here. Instruments are
described by structure, with short attributed quotes, as the repository
already does against DSM-5 and C-SSRS.

---

## 1. What is there today, stated accurately

Worth writing down first, because the brief I was given contains three
factual errors and all three change the economics of the decision.

### 1.1 Three corrections, all load-bearing

**One: the authored debrief is not Shira's. It is Alon's.** The brief says
`shira` is the only case with an authored debrief. It is not: `shira` is an
`assessment` case
([`content/patients/shira/index.ts:68`](../packages/engine/src/content/patients/shira/index.ts)
sets `mode: 'assessment'`) and carries no `presentation.debrief` at all. The
one authored debrief in the repository belongs to `alon`
([`content/students/alon/index.ts:109`](../packages/engine/src/content/students/alon/index.ts)),
who is `role: 'teacher'`, and it holds 45 rules: 21 `strength`, 18 `growth`,
6 `insight`. That is the quality bar, and it is a teaching case rather than a
therapy case.

**Two: ten of the eleven patient cases are not waiting for arc feedback.
They already have the best feedback in the game.** Of the eleven patient
cases, ten are `mode: 'assessment'` (`avi`, `bracha`, `dana`, `doron`,
`hana`, `lior`, `noa`, `ran`, `shira`, `yigal`). Those end in
`assessment/scoring.ts::grade()`, which produces up to a dozen specific,
conditional sentences about what the player asked, missed, invented and
over-reached. `reviewArc` returns `null` for them by design, and
`caseDebrief` returns `null` because they have no authored debrief. They do
not see a bare tally. They see the strongest coaching this codebase
contains.

**Three: exactly one shipped case depends on the arc review, and it is
`itay`.** `itay` is the only arc-mode patient case, six sessions
([`content/patients/itay/index.ts`](../packages/engine/src/content/patients/itay/index.ts)),
and he has no `presentation.debrief`. So the gap the brief describes, a run
that ends in counts with no interpretation, is real, and today it is one
case wide. `alon` is also arc mode but has the 45 rules.

That changes the decision from "fix ten broken endings" to "decide what the
arc ending is before more arc cases are written." It is a cheaper problem
and a more urgent one: every future arc case inherits whatever is decided
here, and `caseDebrief` currently makes per-case authoring the only way to
get anything at all.

### 1.2 What the arc ending renders today

`reviewArc` returns, for an arc case
([`review.ts:378`](../packages/engine/src/engine/review.ts)):

- `closing`: between two and four Hebrew sentences naming the outcome, its
  cause, the arrival, and which session opened the patient.
- `sessions[]`: per hour, the `summarize()` notes, the turns used, the
  ordered list of techniques used, the hidden-vitals `delta`, and an `inert`
  flag.
- `turningPoints`: the session where the alliance moved most each way, or
  null.
- `arrival`: one of four named situations, explicitly not four rungs.
- `tally`: counts per technique, most used first.

`apps/web/src/ui/ArcEnding.tsx` renders the closing lines, the per-hour
notes, and the tally under the heading `מה עשית` with `MECHANIC_NOTE`
beside it. It deliberately does not render `arrival` or any `delta`, and its
own header says why.

### 1.3 Four facts about the data model that decide what is affordable

These were checked in the code and they are the whole cost argument in
section 7.

**The arc transcript survives the whole run.** `transcript` is initialised
once in `initialState` and is never cleared at `START_SESSION`
([`reducer.ts:291`](../packages/engine/src/engine/reducer.ts)); each session
appends a narration marker and keeps going. Every therapist line carries
`technique: TechniqueId | null`
([`types.ts:311`](../packages/engine/src/engine/types.ts)). So at
`case_closed` the engine holds the complete, move-tagged record of what the
player said across six hours.

**The order of moves inside each hour survives too.** `closeSession` writes
`techniquesUsed: state.recentTechniques`
([`reducer.ts:244`](../packages/engine/src/engine/reducer.ts)), and
`recentTechniques` is appended oldest-first and cleared only at
`START_SESSION`. Therefore `repeatsOf()` and the whole fatigue rule can be
replayed exactly over a finished save, for every save ever written, with no
new field. **Repetition feedback is free.**

**The vitals at each turn do not survive.** `SessionRecord` keeps
`vitalsBefore` and `vitalsAfter` for the hour and nothing in between. No
action log is stored either, only prose, so a run cannot be replayed from a
save. Therefore the `modifiers` in `techniques.ts`, including the
`replace: true` entries the file itself calls backfires, **cannot be
reconstructed after the fact.** Misfire feedback is not free. It costs one
new field, a schema bump from 4, a migration, and a `save.ts` validator
entry.

**The C++ port does not block any of this.** `packages/engine-cpp` mirrors
only `Vitals`, `VitalsDelta`, `Findings` and a five-field `GameState`
(`vitals`, `topic_trust`, `flags`, `recent_techniques`, `session_index`,
`turns_remaining`, `findings`) in
[`include/therapy/state.hpp:87`](../packages/engine-cpp/include/therapy/state.hpp).
It carries neither `transcript` nor `history`. Adding a per-move record to
the TypeScript engine does not touch it. (The coaching documents record a
dispute in which a rename was resisted because it would break the C++ port:
that reasoning does not extend to adding a field the port does not mirror.)

---

## 2. How helping skill is actually assessed

The brief asked which instruments exist, which are validated and against
what, and which are usable. Empathy instruments are deliberately out of
scope: another session is covering ENACT and EQUIP on
`claude/empathy-research`.

### 2.1 The short answer

There is no validated, transdiagnostic, freely usable observational
instrument for generic helping skill. What exists is a set of
model-specific and often disorder-specific rating scales, most of them
rating adherence and competence separately, most of them of mixed
psychometric quality, and most of them licence-encumbered or of unclear
licence.

The most useful single source I reached is a COSMIN-based psychometric
review of therapist competency rating scales ✅
([Hughes, University of Sheffield thesis, open access](https://etheses.whiterose.ac.uk/id/eprint/19848/1/Thesis%20L%20Hughes.pdf)).
It identified **15 scales** across seven therapeutic models, found
psychometric evidence for twelve of them across 13 studies, and found none
at all for three (the UCL structured-observation scale, BFM-TCAS, MACT). Its
summary: eight scales showed good reliability and validity, two showed good
reliability only, the CTS-Psy gave conflicting results across two studies,
and **"the CTS and the CTS-R showed the weakest psychometric results."** It
also notes that eleven of the fifteen are disorder-specific.

One sentence from that review is a direct warning to this project, and it is
quoted because it cuts against what I am about to recommend in section 7:

> "setting a generic, transdiagnostic criterion for therapist competency
> across theoretical models is unlikely to be feasible or applicable for the
> use in clinical practice (Piper & Ogrodniczuk, 1999)."

That is a claim about clinical practice rather than about a game, and the
game is not claiming to measure competence. But a design that wants one
feedback engine across eleven cases is reaching for exactly the generic
criterion that sentence says does not exist. Section 7 answers it by not
claiming competence at all.

### 2.2 The instruments, with licence status

| instrument | what it rates | validation | usability |
|---|---|---|---|
| **MITI 4.2.1** (Moyers, Manuel & Ernst) | therapist behaviour in motivational interviewing only: 4 global ratings 1 to 5 plus 10 behaviour counts | its own competence thresholds are *"based upon expert opinion, and currently lack normative or other validity data to support them"* ✅ (quoted in [`docs/coaching/datasets.md`](coaching/datasets.md) §1.1 from the manual) | free download, but every page reads "Draft: Do not cite without permission" and the recommended citation calls it an unpublished manual. Taxonomy safe to build on with attribution; reproducing its definitions and anchors is not. ⚠️ |
| **MISC 2.5** | therapist *and* client, three passes over the whole recording, 7 globals, 17 therapist behaviour categories | no coefficients in the manual itself ✅ (same source) | same unclear licence |
| **CTS / CTS-R** (Young & Beck; Blackburn et al.) | CBT competence, 11 and 14 items, 7-point Likert | weakest psychometrics of the 15 reviewed ✅ (Hughes). A separate comparison found only early-treatment ratings predicted symptom reduction ⚠️ | distributed through the literature and the Beck Institute. I could not establish free-use status ❌ (searched: "CTS-R free availability licence") |
| **ACCS** (Muse et al. 2017) | core and CBT-specific competence, 22 items, 8 domains, 4-point scale, transdiagnostic | among the eight with good reliability and validity; one of only three scales showing responsiveness to change as trainees progress ✅ (Hughes) | not established ❌ |
| **CCS-R** (Lambie et al. 2018) | counselling trainee performance: 12 skill items, 11 disposition items. One of only two instruments found for rating trainee counselling performance generally ⚠️ | EFA and CFA on 1,070 practicum evaluations supported a two-factor model ⚠️; Chinese adaptation reports inter-rater reliability .90 ⚠️ | **copyrighted.** The circulating copy of the form carries a copyright notice and directs users to contact the author at UCF for permission ⚠️ |
| **FIS** (Anderson et al. 2009) | performance task, not a session rating: therapist responds to video vignettes of interpersonally challenging patients, rated on eight items | the strongest predictive story in this table: FIS performance relates significantly to patients' treatment outcomes, and the skills were later shown to be trainable ⚠️ (I did not open the 2009 primary) | research instrument, human-coded and labour-intensive; automated scoring has been attempted ⚠️ |
| **Hill helping-skills model** | exploration, insight, action; verbal response modes | "considerable evidence (albeit methodologically limited) for the effectiveness of training programmes involving basic or exploration skills, but minimal evidence about the effectiveness of later-stage skills" ⚠️, with three later studies built to fill that gap (immediacy, challenge, interpretation) ⚠️ | the model is published in a textbook; the response-mode systems appear in the literature |

**The pattern that matters for us.** Almost every instrument in that table
splits its rating into *quantity* and *quality*: the ACS-IDCCD, YACS,
MBRP-AC, MBT-ACS and CTACS all score each item twice, once for frequency
and once for skill ✅ (Hughes). The field decided long ago that counting
what was done is a different measurement from judging how well it was done,
and it kept both because neither substitutes for the other. That split is
the subject of section 5.

### 2.3 What I could not reach

- **MITI 4 reliability coefficients** ❌. The primary (Moyers et al. 2016)
  is behind reCAPTCHA; [`docs/coaching/datasets.md`](coaching/datasets.md)
  §1.1 already records this and forbids citing any MITI 4 coefficient until
  someone opens the PDF in a browser. That prohibition is inherited here.
- **The CTS-R and ACCS licence terms** ❌ (searched: "CTS-R licence",
  "Assessment of Core CBT Skills permission").
- **The Hughes review is a thesis, not a peer-reviewed article.** Its
  figures about the 15 scales are ✅ on the thesis and ⚠️ on the coefficients
  it quotes from the primary studies, per the inherited-source rule.
- **PubMed and the Cochrane Library both refuse automated access** from
  this session (reCAPTCHA and HTTP 412). Everything attributed to a Cochrane
  review below was read on Europe PMC instead, and the URL is given.

---

## 3. What the evidence says about feedback that works

This is the literature that should decide the design, and it is in better
shape than section 2.

### 3.1 Feedback is not reliably good for you

The founding result, and it is uncomfortable: Kluger and DeNisi's
meta-analysis of 607 effect sizes and 23,663 observations found that
feedback interventions improved performance on average (d = .41) but that
**over a third of them made performance worse**, and that the pattern could
not be explained by sampling error, by the sign of the feedback, or by the
theories available at the time ⚠️ (*Psychological Bulletin* 119, 254 to 284;
I read the authors' own abstract and multiple consistent secondary
descriptions, not the full paper). `[EMP]`

Their explanation, which the instructional-design literature then built on,
is that feedback helps when it directs attention to the task and hurts when
it directs attention to the self.

### 3.2 What makes feedback work, from the largest body of evidence

The Cochrane review of audit and feedback is the biggest controlled
evidence base on giving a professional a summary of their own performance,
which is structurally the thing this game is deciding how to do. I read the
full abstract ✅ on
[Europe PMC](https://europepmc.org/article/MED/22696318)
(Ivers et al. 2012, CD000259.pub3):

- 140 studies analysed; 108 comparisons from 70 studies in the main
  analysis.
- After excluding high risk of bias: 82 comparisons from 49 studies with
  dichotomous outcomes gave a **weighted median adjusted absolute increase
  of 4.3% in compliance with desired practice (IQR 0.5% to 16%)**.
- 26 comparisons from 21 studies with continuous outcomes gave a median
  adjusted change of 1.3% relative to control (IQR 1.3% to 28.9%).
- For *patient* outcomes the median risk difference was **-0.4%** (IQR
  -1.3% to 1.6%).

And the sentence this project should put on a wall, quoted exactly:

> "Multivariable meta-regression indicated that feedback may be more
> effective when baseline performance is low, the source is a supervisor or
> colleague, it is provided more than once, it is delivered in both verbal
> and written formats, and when it includes both explicit targets and an
> action plan."

The 2025 update ✅
([Europe PMC](https://europepmc.org/article/MED/40130784), CD000259.pub4)
covers 292 studies with 678 arms and reports a median absolute improvement
of **2.7% (IQR 0.0 to 8.6)** across 558 dichotomous outcomes from 177
studies, with a meta-analysed mean of 6.2% (95% CI 4.1 to 8.2,
moderate-certainty evidence). So the best-evidenced version of "show a
professional their own numbers" produces single-digit percentage
improvements, and the median of the larger, more recent synthesis is lower
than the older one. `[EMP]`

Two design consequences follow directly, and they are the two the current
screen fails:

1. **Feedback needs a target and a plan.** A count with nothing to compare
   it against is the version with the least support in this literature.
2. **Delivering it once is the weak form.** The arc ending is delivered
   once, at the end of six hours. The session summary already exists and is
   delivered six times.

### 3.3 Grades cancel comments

This is the single most useful finding in this document, and it is the one
that bears directly on `review.ts`.

Shute's *Focus on Formative Feedback* (*Review of Educational Research*
78(1), 153 to 189) ✅, read in full
([author's copy](https://myweb.fsu.edu/vshute/pdf/shute%202008_b.pdf)),
ends in four prescription tables. Table 3, "things to avoid", contains this
entry, quoted exactly:

> **Be cautious about providing overall grades.** "Feedback should note
> areas of strength and provide information on how to improve, as warranted
> and without overall grading. Wiliam (2007) summarized the following
> findings: (a) students receiving just grades showed no learning gains, (b)
> those getting just comments showed large gains, and (c) those with grades
> and comments showed no gains (likely due to focusing on the grade and
> ignoring comments)."

The underlying work is Butler's, and the task-involving versus ego-involving
comparison is reported consistently in secondary sources ⚠️ (I did not open
Butler 1988 itself; the 1997 review describes an advantage for
task-involving comments on a creative task and no such advantage on a rote
task for high achievers, and Ryan and Deci's 1989 commentary disputes the
theoretical framing rather than the result).

If (c) generalises, then `review.ts`'s rule is not merely an honesty
constraint. **It is the empirically correct design**, and more than that:
the tally currently rendered beside the closing lines may be doing the harm
that (c) describes, by giving the eye a figure to settle on instead of the
account. That is section 5's conclusion and it is a falsifiable one.

The rest of Shute's Table 2 and Table 3, verbatim prescriptions, maps onto
this project cleanly:

- "Focus feedback on the task, not the learner."
- "Provide elaborated feedback to enhance learning": describe the what, how
  and why of a problem, which "is typically more effective than verification
  of results."
- "Present elaborated feedback in manageable units", because too much
  "may not only result in superficial learning but may also invoke cognitive
  overload."
- "Do not give normative comparisons", directly or indirectly.
- "Use praise sparingly, if at all", because praise directs attention to
  self.
- "Give unbiased, objective feedback, written or via computer", and this one
  is a point in the game's favour: the review notes computer-delivered
  feedback is sometimes better than human-delivered precisely because
  perceived bias is eliminated.

And Table 4, on timing:

> "For difficult tasks, use immediate feedback. When a student is learning a
> difficult new task (where 'difficult' is relative to the learner's
> capabilities), it is better to use immediate feedback, at least initially
> (Clariana, 1990). This provides a helpful safety net for the learner so
> she does not get bogged down and frustrated."

with the counterweight that delayed feedback has been associated with better
*transfer*, and that this "needs more research." `[EMP]`

### 3.4 Deliberate practice in psychotherapy: real, thin, and mostly about trainee skill

The brief asked whether the literature supports deliberate practice. It
does, weakly, and with an important limitation.

- A 2025 multicentre RCT in *Training and Education in Professional
  Psychology* found therapists given deliberate practice improved more than
  those given self-reflection, unblinded ⚠️.
- Westra et al. (2020) reported that a deliberate-practice workshop on
  responding to ambivalence and resistance produced longer-lasting skill
  acquisition than the same workshop delivered didactically ⚠️.
- Two large RCTs are protocols only, with no results: TRIPS (about 200
  Danish graduate students, DP versus theoretical teaching) ✅ as a protocol,
  and DeeP (N = 240 across three DP/feedback arms plus an active control) ✅
  as a protocol.

The limitation: **nearly all of it measures trainee skill, not client
benefit.** That is honest about what a game can aim at and it is also a
ceiling on what the evidence can promise. `[EMP]` for the direction,
`[THEORY]` for any inference to client outcomes.

### 3.5 The one strong feedback finding in psychotherapy is about the client, not the therapist

Routine outcome monitoring, where the therapist is shown the client's
progress data and warned when a case is off track, has the best evidence in
this field: two-thirds of 24 studies found ROM-assisted therapy superior to
treatment as usual by the same practitioners, with reduced deterioration and
nearly doubled rates of clinically significant change among clients
predicted to do badly ⚠️ (Lambert, Whipple & Kleinstäuber 2018,
*Psychotherapy*; I read consistent secondary descriptions, not the primary).
A Cochrane review reached the opposite verdict, finding insufficient
evidence ⚠️ (Kendrick et al. 2016). `[EMP]`, contested.

**This is a trap for us and it should be named.** It is tempting to read
"feedback works in psychotherapy" off this literature. What works there is
feedback about *the client's trajectory*, measured with validated
instruments, used to change the next session. This game has no client and no
instrument, and `assessment/scoring.ts` already states the principle that
forbids borrowing it: "Nothing here scores whether the patient lived." Any
design that feeds back the simulated patient's outcome is the thing both
that file and the ROM literature's own logic warn against.

### 3.6 Who delivers it, and why the learner cannot

Two findings bound how much the player can be trusted to assess themselves,
and they are the best argument *for* showing them something.

- Physicians' self-assessment against external measures of competence: of 20
  comparisons, **13 showed little, no, or an inverse relationship**, and 7
  showed positive associations ⚠️ (Davis et al., *JAMA* 2006;296(9):1094 to
  1102; read via the PubMed record and consistent secondary sources, the
  full text not opened).
- Mental health providers rating their own skill: **a quarter placed
  themselves at the 90th percentile or above, and none placed themselves
  below average** ⚠️ (Walfish, McAlister, O'Donnell & Lambert 2012,
  *Psychological Reports*). Clinicians overestimated client improvement and
  underestimated deterioration. A 2025 non-peer-reviewed replication found
  much lower self-ratings (mean 59th percentile, 10% below average) ⚠️,
  which is worth noting rather than leaning on.

And on the source: the audit-and-feedback meta-regression says feedback is
more effective when "the source is a supervisor or colleague" ✅ (§3.2). A
game is neither. `[THEORY]` The nearest honest substitute available to this
product is the one `assessment/scoring.ts` already uses: speak as the case
file rather than as an authority, and say plainly what was and was not
asked.

---

## 4. The sharp question: does a frequency count help or mislead?

The brief asked for an honest answer either way, including "nobody has
studied it."

### 4.1 Nobody has studied this exact thing

I found no study of end-of-run technique-frequency counts shown to a learner
in a therapy simulation ❌. Search terms: "technique frequency feedback
counselling trainees", "behaviour counts versus global ratings feedback
skill acquisition", "frequency count feedback simulation debrief
counselling". The closest literature is adjacent in five directions and none
of them is this. Anyone who tells the owner that counts are known to work,
or known to fail, is overclaiming.

### 4.2 Four reasons to think counts are weak as the main dish

**One. A count is the operationalisation of adherence, and adherence does
not predict outcome.** Waltz, Addis, Koerner & Jacobson (1993) drew the
distinction the whole field still uses: adherence is whether prescribed
techniques were used and proscribed ones avoided, competence is the skill
with which they were delivered, and adherence is "necessary but not
sufficient" ⚠️. Webb, DeRubeis & Barber's meta-analysis of 36 studies then
tested both against outcome: **adherence r = 0.02, competence r = 0.07,
neither significantly different from zero**, with competence significant
only in the depression subset ⚠️ (*JCCP* 78, 200 to 211; read via multiple
consistent secondary descriptions, primary not opened). Later work is not
uniform: a 2024 update reported a small significant competence association
and still none for adherence, and a 2019 child and adolescent meta-analysis
found a small significant adherence association ⚠️. `[EMP]`

A tally of techniques is a purer adherence measure than anything in those
studies, because it does not even check whether the technique was indicated.

**Two. Counting discrete actions can invert the ordering of expertise.**
This is the sharpest result I found. Hodges, Regehr, McNaughton, Tiberius &
Hanson, "OSCE checklists do not capture increasing levels of expertise,"
*Academic Medicine* 74(10):1129 to 1134, 1999 ⚠️:

> "on global scales, the experienced clinicians scored significantly better
> than did the residents and clerks, but on checklists, the experienced
> clinicians scored significantly worse than did the residents and clerks"

with the conclusion that "binary checklists may not be valid measures of
increasing clinical competence." Regehr et al. (1998) found global rating
scales outperformed checklists on inter-station reliability and on construct
and concurrent validity ⚠️.

**This result is contested and the document says so.** Ilgen et al. (2015),
a systematic review of 45 studies, concluded that "the evidence in favour of
checklists is not as weak as might have previously been thought" ⚠️, and
Wood and Pugh (2019) found checklists as sensitive to training level as
rating scales for most stations ⚠️. I could not reach a source explaining
the mechanism behind the original inversion ❌, so the common explanation
that experts skip routine steps is unverified. `[EMP]`, contested.

**Three. The field's own count-based instrument disowns its own
thresholds.** MITI 4.2.1 is built from exactly ten behaviour counts, and
about its competence cut-points the manual says they "are based upon expert
opinion, and currently lack normative or other validity data to support
them" ✅ (quoted from the manual in
[`docs/coaching/datasets.md`](coaching/datasets.md) §1.1). The reflection to
question ratio of 2:1 that gets repeated as a standard is expert opinion.

**Four. A count has no meaning without a goal, and this game has no goal to
give it.** The MITI manual requires that "Coders must be told prior to
coding what the designated change goal is," and without it, in the manual's
own words, "interrater reliability cannot be achieved" ✅ (same source). The
same holds for the game: "you reflected 14 times" is uninterpretable because
nothing says what 14 should have been, and nothing can say it, because the
right number depends on the patient. The audit-and-feedback meta-regression
says the same thing from the other end: feedback is more effective "when it
includes both explicit targets and an action plan" ✅ (§3.2). The tally has
neither, and `review.ts` is right that it cannot be given one without
inventing the number it refuses to invent.

### 4.3 Two reasons counts are not nothing

**One. Count-shaped feedback demonstrably changes what a trainee does.**
ClientBot ✅ (Tanana, Soma, Srikumar, Atkins & Imel, *JMIR* 21(7):e12529,
2019, read in full on
[PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC6662153/)) is the closest
existing system to this game. 151 non-therapists were randomised to
immediate feedback on their use of open questions and reflections, or to
education and encouragement only. Results: the feedback group used **91%
more reflections during practice (P<.001), 76% more after feedback was
removed (P<.001), and 31% more listening skills overall afterwards
(P<.001)**. Open questions rose during training but did not persist, which
the authors read as evidence that "certain skills may not improve with
performance-based feedback." `[EMP]`

Three things about how that feedback was delivered matter more than the
result:

- It was **per utterance**, not aggregated. The system classified each
  trainee response into a skill category as it was typed. In the paper's
  words: "that feedback takes the shape of classifying each response from
  the trainee into basic counseling skills."
- It was **immediate**, during practice, not at the end of a run.
- It was **labelled against a taxonomy with a known meaning**, the MISC, and
  the classifier's human agreement was reported (kappa .39 to .79).

So the best evidence that counting helps is evidence for counting *at the
moment of the move*, which is the opposite end of the run from where this
game puts its tally.

**Two. The learner genuinely cannot see their own behaviour.** Section 3.6:
clinician self-assessment correlates with external measures little, not at
all, or negatively in 13 of 20 comparisons, and no mental health
professional in Walfish's sample placed themselves below average. A tally is
a mirror. A mirror can be worth having even when the number on it means
nothing, and that is the honest defence of keeping the tally: not as
feedback, but as a fact the player could not otherwise know about
themselves. `[THEORY]`

### 4.4 The verdict, separated from my judgment

**What the literature establishes.** Counts measure adherence; adherence
does not predict outcome (r = 0.02, ns). Count-based instruments in this
field do not claim validated thresholds. Count-shaped feedback delivered per
move and immediately changes trainee behaviour, at least for reflections.
Checklist-style counting has, in at least one well-known study, ordered
experts below novices, and that study is contested.

**What is my design judgment, not a finding.** That the tally on the current
arc-ending screen is the weakest element on that screen, and that by the
grades-cancel-comments result in §3.3 it may be actively reducing how much
of the closing account a player takes in. `[GAME]` This is testable and
section 7.5 says how.

**What is my judgment and reaches further than the evidence.** That counts
should stay, below the prose, labelled as they already are, and that the
design effort should go into what sits above them. Removing them loses the
mirror in §4.3 and gains nothing the evidence requires. `[GAME]`

---

## 5. What existing simulations actually show at the end

Four systems, concretely, because the brief asked for two or three.

### 5.1 ClientBot: per-utterance labels, no ending screen at all

Covered in §4.3. Worth stating the negative: ClientBot's educational
mechanism is entirely in-run. The paper's framing of why is a criticism of
how this game currently works, quoted exactly from the introduction:

> "Even when feedback is available, it usually occurs long after the actual
> performance of the therapy and is generally vague"

and, quoting Beutler, that trainees "are provided with suggestions for
addressing crises and major problems too late to benefit the patient." ✅

### 5.2 MPathic-VR: a score, and then you do it again

A blinded multisite RCT in second-year medical students, MPathic-VR
(N = 210) versus computer-based learning (N = 211), found significantly
higher OSCE composite scores for the simulation arm ⚠️ (Kron et al.,
*Patient Education and Counseling* 100(4), 2017). The secondary mixed-methods
analysis ✅
([PMC](https://pmc.ncbi.nlm.nih.gov/articles/PMC6906619/), n = 206) reports
OSCE means of 0.806 (SD 0.201) versus 0.752 (SD 0.198), F(1,414) = 6.09,
P = .01.

What it shows the learner, from that paper, exactly:

> "After completing each full scenario, the system provided automated
> feedback, and the learner repeated the scenario."

and the score is a sum of per-exchange point values: "For each exchange with
the VH, the system recorded a point value (3-point scale of optimal to worst
with lower scores reflecting better performance) and summed points for an
overall MPathic-VR score for each scenario."

So MPathic-VR does exactly what `review.ts` forbids: it aggregates per-move
points into one figure. It is also the strongest controlled result in this
section. The honest reading is that **the repeat, not the score, is the
plausible mechanism**: the design's distinctive feature is that feedback
arrives and then the learner immediately replays the same scenario, and the
paper measures improvement between first and second run. The students'
reported reasons for valuing it were "providing immediate feedback, teaching
nonverbal communication skills, and preparing them for emotion-charged
patient encounters" ⚠️, none of which is the number. `[THEORY]` for the
attribution to replay rather than score.

### 5.3 Lyssn: counts, globals, and "High Points"

Lyssn is the commercial system that automates MITI coding of real sessions.
Its own documentation describes an MI report organised into **Summary
Scores, Global Ratings, and Provider Behavior Counts**, plus **"High Points"
marking exemplary instances of these behaviors in the transcript for
positive feedback and coaching** ⚠️ (vendor documentation; I did not reach a
sample report or an independent validation ❌, and its 80% machine-human
agreement benchmark is vendor-reported).

The "High Points" device is the one idea in this section that transfers to
this game without breaking any rule: **it points at a line in the transcript
instead of aggregating over the transcript.** A moment in a conversation is
not a clinical measure. It is a quotation.

### 5.4 The 2026 micro-randomised trial: the learner's own answer versus the model's

The most recent and most directly relevant study I found ✅
([arXiv 2611.09912](https://arxiv.org/abs/2611.09912), Louie, Converse, Yang
& Brunskill, PMLR 339:43 to 69, 2026). A graduate psychotherapy course
(n = 25, 5 weeks) with LLM-simulated patients and a post-practice activity,
micro-randomised across four conditions crossing AI feedback
(present/absent) with reflection granularity (utterance-level versus
session-level). Two findings:

- **Utterance-level reflection paired with AI feedback significantly
  outperformed all conditions** on engagement and perceived educational
  value.
- "Students valued comparing the AI suggestions to their own rather than
  passively accepting them."

Caveats stated: n = 25, a workshop paper, self-reported engagement and
educational value rather than measured skill, and no client outcome. `[EMP]`
for the direction, weak.

Both findings favour the same shape: **per move rather than per session, and
side by side with what the player actually did rather than instead of it.**

### 5.5 Standardized patients: first person, behaviour-specific, no score

Standardized-patient programmes converge on a feedback form that is worth
copying because it needs no number and no authority. Across several
institutional guides ⚠️ (University of Alberta's CORBS model, West Virginia,
McMaster, UC Riverside; these are training guides, not a systematic review,
and I did not find one ❌), the pattern is:

- the SP speaks from the patient's experience, not about medical content;
- in first person and tied to a specific behaviour ("When you smiled and
  introduced yourself, I felt comfortable");
- soon after the encounter;
- balanced, with explicit warnings against overloading the learner with
  negatives;
- sometimes with video clips marked at the key moments.

That is, line for line, a feedback instrument built entirely out of moments
and consequences and containing no figure of any kind. It is also what
`signals.ts` and `summarize()` already do in this codebase, one level too
coarse.

### 5.6 And the debrief literature itself is weaker than its reputation

Because this document should not round thin evidence into a recommendation:
a 2020 meta-analysis across nursing simulation reviews found an overall
effect of debriefing method on learning outcomes of 0.31, **not
statistically significant** (95% CI -0.33 to 0.96, p = 0.34), with the
authors concluding that evidence is insufficient to identify the most
effective debriefing method ⚠️. A 2012 JBI review could not meta-analyse at
all because of heterogeneity ⚠️. One 2021 study found debriefing *quality*
did not appear to increase learning in interprofessional simulation ⚠️. I
did not open Cheng et al.'s 2014 meta-analysis ❌.

So: "every simulation ends in a debrief" is true, and "debriefs are proven
to work" is not.

---

## 6. What all of that adds up to, before the designs

Five things the evidence supports, in the order they constrain the design:

1. **No figure beside the prose.** `review.ts`'s rule is supported by
   §3.3 independently of the honesty argument, and §4.2 says the specific
   figure now on screen measures adherence, which predicts nothing. `[EMP]`
2. **Per move, not per run.** The two systems with positive controlled
   results (§5.1, §5.4) both feed back at the granularity of a single
   utterance, and the one that aggregates (§5.2) plausibly works for a
   different reason. `[EMP]`
3. **Sooner than the sixth hour.** Shute's Table 4 for difficult tasks,
   ClientBot's whole design, and the audit-and-feedback finding that
   feedback delivered more than once is more effective. The session summary
   is already there, six times a run. `[EMP]`
4. **A target, or else it is not feedback.** §3.2. The game cannot supply a
   numeric target, but it can supply the only target that is honest here:
   *what the room would have taken at that moment*, which is a fact about
   the game's own model rather than a clinical claim. `[GAME]`
5. **First person, about the task, elaborated, in small units, no praise.**
   §3.3 and §5.5 agree, and `signals.ts` already writes in exactly this
   register. `[EMP]`

---

## 7. Three designs

Every one of these works without inventing a clinical number, works for all
twelve shipped cases, and is costed against the four facts in §1.3.

### 7.1 Design A: the default debrief

**What it is.** `caseDebrief` returns `null` for any case without authored
rules, which is every case but `alon`. Change it so the engine ships a
**default rule set** that applies to every arc case, which an authored
`presentation.debrief` extends or overrides rather than replaces. The
default rules are keyed only on what `reviewArc` already derives, in the
`strength` / `growth` / `insight` shape that `alon` proves works.

**What it can say today, with no new state.** This is the surprising part of
§1.3 and it is the reason this design is first:

- *Arrival.* Four named situations, each with a growth line that is a
  suggestion rather than a verdict. `arrival` is already computed.
- *The inert hour.* `ArcSessionReview.inert` already marks an hour where
  neither the relationship nor the understanding moved. "Three of six hours
  moved nothing" is a fact about the player's play, not a score, and it is
  on the object now.
- *Repair.* `turningPoints.cost` names the hour the relationship fell, and
  the per-session deltas after it say whether the player ever got it back.
  "It fell in the fourth hour and you never came back to it" is derivable
  and is the single most useful sentence a supervisor says.
- *Repetition, in full.* Because `techniquesUsed` preserves the order within
  each hour (§1.3), `repeatsOf()` and `TECHNIQUES[id].fatigue` can be
  replayed exactly. The game can say "the fourth reflection in a row bought
  almost nothing, and she got more guarded each time," which is a statement
  about a mechanic the player was never told about, phrased as a
  consequence. **This is the count turned into feedback:** not "you
  reflected 14 times" but "you reflected four times running and the fourth
  one cost you."
- *The move never played.* `tally` says which of the eight never appeared.
  That is currently rendered as an absence in a list; as a sentence it
  becomes a target, which is what §3.2 says feedback needs.

**What it cannot say.** Anything requiring the vitals at a given turn, which
is every wrong-moment misfire. The `replace: true` modifiers, which
`techniques.ts` calls the heart of the design, stay invisible.

**Cost.** Low to medium, and entirely inside the engine plus two screens.

- `presentation.ts`: change `caseDebrief` so a missing `presentation.debrief`
  no longer returns null for an arc case, and merge default rules with
  authored ones. Perhaps 40 lines.
- A new default rule table. The rules cannot be plain `DebriefRule`s,
  because `Condition` evaluates against `GameState` and these key on
  `ArcReview`. Either add a second rule type over `ArcReview`, or compute
  the handful of facts into flags at `closeSession`. The first is cleaner
  and touches no save. Perhaps 150 to 250 lines including the Hebrew, in
  both genders, with role overrides via `techniqueLabelFor`.
- `apps/web/src/ui/ArcEnding.tsx` and `apps/mobile/src/components/ArcEnding.tsx`:
  render three sections instead of one. The web app already has
  `CaseFeedback` doing exactly this layout for `alon`, so it is mostly
  reuse.
- Tests in `review.test.ts` and a presentation test.
- **No schema change, no migration, no C++ change, and it works on every
  save ever written,** which is the property `review.ts` built the whole
  selector architecture to get.

**The risk.** Generic sentences are worse than authored ones. `alon`'s 45
rules are specific because a human wrote them about a specific boy. A
default rule set is the thing section 2.1's quoted warning is about. The
mitigation is that the defaults speak about mechanics the engine actually
knows (repetition, inertia, repair, the unplayed move) and never about the
patient's psychology, which is the part only an author knows.

### 7.2 Design B: the annotated arc

**What it is.** Record, for each therapist turn, what the move actually did:
the resolved delta, and whether a `replace: true` modifier fired. At the end
of the arc, show between three and six **moments**: the player's own line
from the transcript, and one sentence about what it did in the room. Lyssn's
"High Points" (§5.3), the standardized patient's "when you did X, I felt Y"
(§5.5), and the micro-randomised trial's utterance-level reflection (§5.4),
in the register `signals.ts` already writes in.

**Why it is the one the simulation literature actually supports.** Every
positive result in section 5 is at move granularity. This is the only one of
the three designs that reaches it.

**Cost.** Medium, and it is the only design that touches the save format.

- `types.ts`: a new `moves: MoveRecord[]` on `GameState`, where
  `MoveRecord` is `{ session, turn, technique, delta, misfired }`. A
  parallel array rather than extra fields on the transcript entry, because
  both apps render the transcript and `REPHRASE` indexes into it by
  position: widening that entry risks two renderers and one reducer case for
  no gain.
- `reducer.ts`: about five lines at the single place a technique resolves.
- `save.ts`: one `REQUIRED` entry, one migration (`moves: s.moves ?? []`),
  `SCHEMA_VERSION` 4 to 5.
- A `moments()` selector choosing which three to six to show, plus the
  sentence table. Call it 200 lines with the Hebrew in both genders.
- Both `ArcEnding` components.
- No C++ change (§1.3).

**The cost that is not lines of code.** A run finished before this ships has
no `moves`, so the moments section is empty for it. `reviewArc`'s header is
proud that it "also works on every save written before this file existed."
This design gives that up for its best section. The migration can fill
`moves: []` honestly, and the screen can omit the section rather than
explain itself, but the property is gone.

**The second risk.** Choosing which moments to show is a judgment, and a
badly chosen set is worse than none. Picking by largest absolute delta will
select the dramatic moves and systematically omit silence, which is the move
the game most wants a player to learn.

### 7.3 Design C: the prospective read

**What it is.** Not feedback on the hour that ended, but a read on the hour
about to start. At each session summary, one or two sentences about what the
room will take now, derived by running `resolveTechnique` over the saved
state for each of the eight moves and reporting only the cliffs: where a
`replace: true` modifier would fire, and where one has stopped firing.
"Where she is now, naming the contradiction would break something. An
interpretation would land."

**Why it is worth considering at all.** It is the only design that satisfies
§6.3 and §6.4 simultaneously. It arrives six times rather than once, and it
supplies the one target the game can honestly state: not a number the player
should have hit, but the state of the model at a named moment. It also needs
no new state and no authoring, because `resolveTechnique` is pure and the
state it needs is already saved.

**Cost.** Lowest of the three.

- One selector, perhaps 80 lines with the Hebrew, in the engine.
- The session summary screens in both apps already render `sessionNotes`; it
  can either join them or sit beside them.
- No schema change, no migration, no C++ change, works on every save.

**The objection, which is serious.** `review.ts` refuses to print the vitals
because `signals.ts` exists so the player reads a person rather than a
dashboard. Saying "an interpretation would land now" is one short step from
printing the alliance, and a player who gets it six times a run will learn
to read it as a gauge. That would undo the blind intake and the whole
observation layer.

**The mitigation, and whether it is enough.** Say it only at the cliffs,
never on the smooth parts, so it reports a discontinuity rather than a
level; phrase it in the patient's observable terms rather than the move's;
and consider gating it to the first two sessions of a player's first arc, as
the safety net Shute's Table 4 describes for a difficult task, withdrawn
once the player has the idea. I am not confident the mitigation holds, and
that is why this is third. `[GAME]`

### 7.4 What I would choose

**A first, then B. Not C.**

Design A, because it is the only one that fixes the actual gap (§1.1: one
shipped case and every future arc case end in counts with no
interpretation), because its whole content is already computed and sitting
unused on an object two screens receive, because the repetition finding in
§1.3 turns the one number `review.ts` permits into the one kind of sentence
§3.3 says works, and because it costs no migration and keeps the property
that every old save still renders.

Design B second, because it is the only one that reaches the granularity
every positive result in section 5 shares, and because `techniques.ts` calls
the misfire modifiers the design pillar of the game while the game never
once tells a player a misfire happened. It costs a schema bump, and a schema
bump is worth paying for the game's central mechanic becoming visible. It
should ship after A because A's sentences are the frame B's moments hang
in, and because shipping B first would mean choosing moments before deciding
what the ending is for.

Not C, for now. Its mechanism is the strongest of the three and its risk is
the only one that could damage something the game already does well. It
should be revisited after A ships, as an experiment on new players only.

**And one thing that is not a design: move the tally down.** Put the account
first and the counts last, under their existing `MECHANIC_NOTE`. §3.3 says a
figure read alongside comments cancels the comments, and the current screen
renders the closing lines, then six blocks of session notes, then the tally,
which is already close to right. Do not add a second figure anywhere.
`[EMP]` for the principle, `[GAME]` for the ordering.

### 7.5 What would have to be true for me to be wrong

Stated so it can be checked rather than argued.

1. **If the grades-cancel-comments result does not generalise from
   schoolchildren's grades to a labelled mechanic count beside a prose
   account.** This is the load-bearing inference of the whole document and it
   is a generalisation I made, not a finding (§3.3, ⚠️ on Butler itself).
   *Test:* show ten players the current screen and ten the same screen with
   the tally removed, then ask both groups what the account said. If recall
   is the same, the tally is harmless and Design A's urgency drops.
2. **If players do not read the closing account at all.** Everything here
   assumes prose is read. If the ending screen is skipped, then the
   granularity argument in §6.2 is the only one that survives and **Design B
   should go first**. *Test:* time on the ending screen.
3. **If the misfire is already legible.** `signals.ts` reports a rupture and
   `summarize` says "משהו נסדק בקשר." If players already attribute that to
   the move they just played, Design B's moments add nothing and A is
   sufficient on its own.
4. **If the checklist-inversion result (§4.2) is wrong.** Ilgen 2015 and
   Wood and Pugh 2019 both push back, and I could not reach a mechanism. If
   the inversion is an artefact, one of the four arguments against counts
   falls, though the adherence result and the no-target argument do not.
5. **If per-case authoring turns out to be cheap here.** `alon` has 45
   rules. If the owner can write 45 rules per case at a pace that keeps up
   with the roster, then authored beats generic on every axis and the right
   answer is to extend `caseDebrief` to arc cases and write the rules,
   which is section 2.1's quoted warning vindicated. Design A is the hedge
   against authoring being expensive, and I do not know what it costs him.
6. **If the product is for people who will also treat real clients.** This
   whole document reasons about trainee skill, because that is what the
   evidence in §3.4 measures. Nothing here licenses a claim about client
   benefit, and if the owner wants one, the honest answer from §3.5 is that
   it would require a different study with different ethics.

---

## 8. What I considered and rejected

- **An aggregate competence score, however labelled.** Forbidden by
  `review.ts`, and §4.2 says the thing it would aggregate predicts nothing.
  Rejected twice over.
- **Adapting MITI's four global ratings (1 to 5) to the arc.** Tempting: it
  is the one instrument built for exactly this and the repository has
  already read the manual. Rejected because the game has no designated
  change goal, which the manual says makes interrater reliability
  unachievable ✅, because the licence is unclear and the manual says "Draft:
  Do not cite without permission" ✅, and because a 1 to 5 global rating is
  the score `review.ts` forbids wearing an instrument's name, which is worse
  than an invented number because it borrows authority it has not earned.
- **Percentile or cohort comparison ("you used silence less than most
  players").** Shute's Table 3, verbatim: "Do not give normative
  comparisons." ✅ It would also require persistence across runs, which the
  game deliberately does not have.
- **Feeding back the patient's outcome.** `assessment/scoring.ts` already
  states the principle and §3.5 explains why borrowing the ROM literature
  here would be a category error.
- **An LLM-written debrief through `packages/server`.** Attractive, and it
  is the one path that gets `alon`-quality specificity without authoring.
  Rejected for this round on two grounds, both from the repository's own
  research: a model writing clinical-sounding prose about a fictional
  patient is the dishonesty `review.ts` exists to prevent, one layer up; and
  [`docs/coaching/validation.md`](coaching/validation.md) §4.1 documents the
  finding that LLM evaluators score low-resource languages over-generously,
  up to a 43% gap in acceptance rate at a global threshold while pairwise
  accuracy stays above 90% ✅ (the primary is Zhou, Resck, Hui & Korhonen,
  [arXiv:2607.14480](https://arxiv.org/abs/2607.14480), across 23 languages
  and eight evaluators; I did not open it myself, so it is ⚠️ here and ✅ on
  that document), which means the predictable failure is a
  Hebrew-speaking player being told they did better than they did, invisibly.
  That is an argument for deriving the ending from the engine, which is what
  all three designs do.
- **Persisting a learner record across runs.** Out of scope for the brief,
  and it is where normative comparison and aggregate scoring come back in
  through the side door. Worth its own document if the owner wants it.

---

## 9. Sources

Grouped by what they were used for. Every claim in this document traces to
one of these, and the ✅ / ⚠️ / ❌ marks are per §0.

**Read in full in this session (✅)**

- Ivers N, Jamtvedt G, Flottorp S, et al. *Audit and feedback: effects on
  professional practice and healthcare outcomes.* Cochrane Database Syst Rev
  2012;(6):CD000259. Abstract with all figures read at
  [Europe PMC](https://europepmc.org/article/MED/22696318). Source of the
  4.3% median, the IQRs, and the quoted moderator sentence in §3.2.
- Ivers N, Yogasingam S, Lacroix M, et al. *Audit and feedback: effects on
  professional practice.* Cochrane Database Syst Rev 2025;3:CD000259.
  [Europe PMC](https://europepmc.org/article/MED/40130784). Source of the
  2.7% median and the 6.2% meta-analysed mean.
- Shute VJ. *Focus on Formative Feedback.* Review of Educational Research
  2008;78(1):153-189.
  [Author's copy](https://myweb.fsu.edu/vshute/pdf/shute%202008_b.pdf).
  Tables 2, 3 and 4 read in full. Source of every verbatim prescription in
  §3.3, including the Wiliam summary on grades and comments.
- Tanana MJ, Soma CS, Srikumar V, Atkins DC, Imel ZE. *Development and
  Evaluation of ClientBot.* J Med Internet Res 2019;21(7):e12529.
  [PMC6662153](https://pmc.ncbi.nlm.nih.gov/articles/PMC6662153/). Source of
  the 91% / 76% / 31% figures, the per-utterance description, and the quoted
  criticism of delayed vague feedback.
- Guetterman TC, Sakakibara R, Baireddy S, et al. *Medical Students'
  Experiences and Outcomes Using a Virtual Human Simulation.* J Med Internet
  Res 2019;21(11):e15459.
  [PMC6906619](https://pmc.ncbi.nlm.nih.gov/articles/PMC6906619/). Source of
  the OSCE means, the per-exchange point scale, and the quoted
  feedback-then-repeat design.
- Louie R, Converse E, Yang D, Brunskill E. *Micro-Randomized Trial of an
  AI-Simulated Practice Tool for Therapeutic Skills.* PMLR 339:43-69, 2026.
  [arXiv:2611.09912](https://arxiv.org/abs/2611.09912). Abstract read in
  full; source of the utterance-level finding and the quoted student
  preference.
- Hughes L. *Psychometric evaluation of therapist competency rating scales.*
  University of Sheffield thesis.
  [White Rose](https://etheses.whiterose.ac.uk/id/eprint/19848/1/Thesis%20L%20Hughes.pdf).
  Read in full for the 15-scale inventory, the per-scale descriptions, the
  psychometric verdicts, and the quoted Piper and Ogrodniczuk sentence.

**Read in this repository, and inherited (✅ on the repo document)**

- [`docs/coaching/datasets.md`](coaching/datasets.md) §1.1 to §1.3, for the
  MITI 4.2.1 and MISC 2.5 structures, the two quoted manual warnings, the
  licence reading, and the standing prohibition on citing MITI 4
  coefficients.
- [`docs/coaching/validation.md`](coaching/validation.md) §4.1, for the
  LLM-evaluator over-generosity finding in low-resource languages, and for
  its primary, [arXiv:2607.14480](https://arxiv.org/abs/2607.14480), which
  that document quotes verbatim and which I did not open myself.
- [`docs/coaching/implementation-plan.md`](coaching/implementation-plan.md)
  §5, whose "no aggregate score" list this document agrees with and extends.
- [`SOURCES.md`](../SOURCES.md), for the standing argument that a precise
  numeric system looks authoritative when it is not.

**Secondary descriptions only, primary not opened (⚠️)**

- Kluger AN, DeNisi A. *The effects of feedback interventions on
  performance.* Psychological Bulletin 1996;119:254-284. 607 effect sizes,
  d = .41, over one third decreased performance. Author's own abstract plus
  consistent secondary sources.
- Webb CA, DeRubeis RJ, Barber JP. *Therapist adherence/competence and
  treatment outcome: a meta-analytic review.* JCCP 2010;78:200-211.
  Adherence r = 0.02, competence r = 0.07, both ns.
- Waltz J, Addis ME, Koerner K, Jacobson NS. *Testing the integrity of a
  psychotherapy protocol.* JCCP 1993;61(4). The adherence/competence
  distinction and "necessary but not sufficient."
- Hodges B, Regehr G, McNaughton N, Tiberius R, Hanson M. *OSCE checklists
  do not capture increasing levels of expertise.* Academic Medicine
  1999;74(10):1129-1134. The quoted inversion.
- Regehr G, MacRae H, Reznick RK, Szalay D. *Comparing the psychometric
  properties of checklists and global rating scales.* Academic Medicine
  1998. Global scales better on reliability and validity.
- Ilgen JS, Ma IWY, Hatala R, Cook DA. *A systematic review of validity
  evidence for checklists versus global rating scales.* Medical Education
  2015, 45 studies. The counterevidence, quoted.
- Wood TJ, Pugh D. *Are rating scales really better than checklists?*
  Medical Teacher 2019. Checklists as sensitive as rating scales for most
  stations.
- Davis DA, Mazmanian PE, Fordis M, Van Harrison R, Thorpe KE, Perrier L.
  *Accuracy of physician self-assessment compared with observed measures of
  competence.* JAMA 2006;296(9):1094-1102. 13 of 20 comparisons little, no,
  or inverse.
- Walfish S, McAlister B, O'Donnell P, Lambert MJ. *An investigation of
  self-assessment bias in mental health providers.* Psychological Reports
  2012. A quarter at the 90th percentile, none below average.
- Lambert MJ, Whipple JL, Kleinstäuber M. *Collecting and delivering
  progress feedback: a meta-analysis of routine outcome monitoring.*
  Psychotherapy 2018. 24 studies, two-thirds favouring ROM.
- Kendrick T, El-Gohary M, Stuart B, et al. Cochrane 2016, finding
  insufficient evidence for ROM. The contrary verdict.
- Anderson T, Ogles BM, Patterson CL, Lambert MJ, Vermeersch DA. *Therapist
  effects: facilitative interpersonal skills as a predictor of therapist
  success.* J Clin Psychol 2009.
- Lambie GW, Mullen PR, Swank JM, Blount A. *The Counseling Competencies
  Scale: validation and refinement.* Measurement and Evaluation in
  Counseling and Development 2018. 1,070 practicum evaluations, two-factor
  model; form marked copyrighted with permission via the author at UCF.
- Kron FW, Fetters MD, Scerbo MW, et al. *Using a computer simulation for
  teaching communication skills.* Patient Education and Counseling
  2017;100(4). The RCT arms and primary result.
- Hill CE and colleagues on helping-skills training effectiveness, including
  the quoted gap between exploration skills and later-stage skills.
- Standardized-patient feedback guides: University of Alberta (CORBS),
  West Virginia University, McMaster, UC Riverside. Institutional training
  guides, not research.
- Nursing simulation debriefing meta-analysis, Nurse Education Today 2020,
  effect 0.31, 95% CI -0.33 to 0.96, p = 0.34.
- Deliberate practice: the 2025 multicentre RCT in Training and Education in
  Professional Psychology; Westra et al. 2020. Protocols read as protocols:
  [TRIPS](https://pmc.ncbi.nlm.nih.gov/articles/PMC9528612/) and
  [DeeP](https://www.ncbi.nlm.nih.gov/pmc/articles/PMC11616299/).
- Lyssn's own MI report structure and "High Points", from vendor
  documentation.

**Searched and not reached (❌)**

- Any study of end-of-run technique-frequency counts shown to a learner in a
  therapy simulation. Terms in §4.1. This is the central gap and the answer
  to question 3 is partly "nobody has studied it."
- MITI 4 reliability coefficients (Moyers et al. 2016, PMC5539964): behind
  reCAPTCHA, as already recorded in `docs/coaching/datasets.md`.
- CTS-R and ACCS licence terms.
- Cheng A, Eppich W, Grant V, et al. *Debriefing for technology-enhanced
  simulation,* Medical Education 2014. Not opened; the debriefing evidence
  in §5.6 rests on the 2020 nursing meta-analysis and the 2012 JBI review
  instead.
- A systematic review of standardized-patient feedback. Only institutional
  guides were found.
- A mechanism for the Hodges checklist inversion.
- The full text of Butler 1988, on which §3.3's underlying result depends.
  Shute's summary of Wiliam's summary of it is ✅ at two removes, and the
  figure therefore inherits ⚠️ under §0's inherited-source rule. **This is
  the weakest link in the document's strongest argument and it is named
  here rather than buried.**

**PubMed and the Cochrane Library both refused automated access** from this
session (reCAPTCHA, HTTP 412). No CAPTCHA was bypassed. Europe PMC served
the same abstracts and is cited in their place.

---

## 10. ההחלטות שהן שלך

שלוש השאלות שהמסמך הזה לא יכול להכריע, ושצריכות תשובה לפני שמישהו כותב קוד.

**1. סדר העבודה: עיצוב א' או עיצוב ב' קודם.** ההמלצה שלי היא א' ואז ב',
והיא נשענת על הנחה אחת שלא אימתתי: שהשחקן בכלל קורא את הטקסט במסך הסיום. אם
לא, הסדר מתהפך. §7.5 פריט 2 מתאר בדיקה שעונה על זה בעשר דקות של צפייה
בשחקנים, ואי אפשר להחליט בלעדיה.

**2. כמה עולה לך לכתוב תוכן.** ל-`alon` יש 45 כללי דיבריף כתובים ביד, והם
טובים בדיוק משום שאדם כתב אותם על נער מסוים. עיצוב א' הוא גידור מול ההנחה
שכתיבה כזו יקרה. אני לא יודע כמה זמן לוקח לך לכתוב 45 כללים לתיק. אם זה זול,
התשובה הנכונה היא להרחיב את `caseDebrief` לתיקי קשת ולכתוב אותם, ולא לבנות
מנוע כללי. זו שאלה עליך בלבד.

**3. האם מותר למשחק לומר מה החדר היה לוקח.** עיצוב ג' הוא היחיד שמספק יעד
אמיתי, והוא גם היחיד שעלול להרוס משהו שהמשחק כבר עושה היטב: `signals.ts`
קיים כדי שהשחקן יקרא אדם ולא לוח מחוונים, ומשפט כמו "פרשנות הייתה נוחתת
עכשיו" הוא צעד אחד מהדפסת הברית. דחיתי אותו, ואני לא בטוח שצדקתי. זו הכרעה
על אופי המוצר, לא על ראיות.

**וארבעה דברים שכבר מוכרעים ולא צריך לפתוח מחדש:**

- **אין ציון.** `review.ts` כבר קבע, ו-§3.3 מוסיף שהראיות החינוכיות תומכות
  בכלל הזה בנפרד מנימוק היושר שבכותרת הקובץ. אין מספר נוסף במסך, בשום צורה.
- **אין השוואה לשחקנים אחרים.** Shute §3.3, מילולית: אין השוואות נורמטיביות.
- **אין משוב על מה שקרה למטופל.** `assessment/scoring.ts` כבר אומר את זה,
  ו-§3.5 מסביר למה השאלה הזאת היא קטגוריה אחרת.
- **לא LLM שכותב את הדיבריף, בסבב הזה.** §8, מהסיבה שמתועדת ב
  `docs/coaching/validation.md` §4.1: מעריך מודל נדיב מדי בעברית, והכישלון
  הצפוי הוא ששחקן עברי יקבל הודעה שהוא טוב יותר משהוא, בלי שזה ייראה בשום
  סטטיסטיקה.

**ודבר אחד שאפשר לעשות השבוע, בלי להחליט כלום:** להעביר את ה-tally למטה
במסך, מתחת לחשבון, ולא להוסיף לידו שום מספר. זה שינוי של שורות בודדות בשני
קבצים, והוא נשען על הממצא החזק ביותר במסמך.
