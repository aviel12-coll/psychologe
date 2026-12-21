# Lab 9 report: Reinventing Language Learning

Replace every `???` with your answer, and leave the rest of the file as it is. Tasks 1 to 4 are
done when no `???` is left in them. Tasks 5 and 6 are for the time that is left.

**Pair members:**

| Name | Student ID |
| ---- | ---------- |
| Aviel Amselem  | 326914744       |
| ???  | ???        |

## Task 1: Target audience

**Success metrics** (the first is the SOM):

1. SOM: about 73,000 users within three years. TAM: 7.3 million students studying abroad (UNESCO, 2023). SOM: 1% of them, where the 1% is our own assumption.
2. Week-4 retention: the percentage of new users who are still active four weeks after signing up.
3. Real conversations: the number of conversations with local people, in the new language, that a user reports per week.
4. Paid conversion: the percentage of active users who pay for a subscription.

**Use cases against metrics** (HIGH = 3, MEDIUM = 2, LOW = 1; sorted by total):

| User and use case | SOM | Metric 2 | Metric 3 | Metric 4 | Total |
| ----------------- | --- | -------- | -------- | -------- | ----- |
| Student abroad, for daily life and friendships in the host country               | HIGH | HIGH      | HIGH      | MEDIUM      | 11   |
| Professional relocating for work, for the workplace and settling in               | MEDIUM | HIGH      | MEDIUM      | HIGH      | 10   |
| Exam candidate, for a language certificate needed for a degree or visa               | MEDIUM | MEDIUM      | LOW      | HIGH      | 8   |
| Traveler, for basic conversations on a short trip               | HIGH | LOW      | MEDIUM      | LOW      | 7   |
| Hobby or heritage learner, for culture and talking with family               | MEDIUM | MEDIUM      | LOW      | LOW      | 6   |

**The user and use case we chose:** A student who spends a semester or more abroad, takes courses in English, and wants enough of the local language to handle daily life and make local friends.

## Task 2: Qualitative research

**Six questions for our users** (warm-up first, core in the middle, sensitive or open-ended last):

1. How many months have you been living in the country where you study?
2. In the last 7 days, how many conversations did you have in the local language that lasted more than a minute?
3. Tell me about the last time you needed the local language.
4. What, if anything, did you do to prepare for that conversation?
5. Since you arrived, what have you used to learn the local language?
6. Can you tell me about a time when language affected how you felt about being there?

**A day in the life of our user:**

1. 07:45: Wakes up in a shared student flat and opens the university WhatsApp group, where all the messages are in English.
2. 08:30: Orders coffee in the local language. The barista hears the accent and answers in English.
3. 09:15: Rides the tram, does five minutes on a language app, and does not catch the service announcement.
4. 10:00: Attends a lecture in English with mostly international classmates.
5. 12:30: Has lunch with other exchange students, and everyone speaks English.
6. 14:00: Goes to the registration office, rehearses one sentence in the queue, and is lost at the first follow-up question.
7. 16:00: Works on a group project. The local students switch to their own language between themselves.
8. 18:00: Buys groceries and uses self-checkout to avoid talking.
9. 20:30: Joins a party, follows about half of a joke, and smiles instead of asking.
10. 23:00: Messages friends at home, and decides again to start learning the language seriously tomorrow.

**Five special characteristics:**

1. Is surrounded by the language every day, but can get by in English and so rarely uses it.
2. Has a fixed end date, often only one or two semesters away.
3. Is a young adult, comfortable with phones and with AI tools.
4. Has a tight budget and an irregular schedule, with free time in short gaps.
5. Is new in the city, with a social circle made up mostly of other international students.

**Five special needs or desires:**

1. To get through today's real situation, such as the landlord, the doctor or the registration office.
2. To feel less embarrassed about making mistakes in front of local people.
3. To make local friends and feel that they belong, instead of living in an international bubble.
4. To see useful progress within days, because the stay is short.
5. To have local people keep talking to them in the local language instead of switching to English.

## Task 3: Quantitative research

**Five quantitative questions:**

1. How many students study abroad each year?
2. What percentage of students who go abroad want to learn or improve a language there?
3. What percentage of international students have no close local friends?
4. How many conversations per week do students abroad have in the local language?
5. How much per month do students abroad spend on learning the local language?

### Slide: our top 3 findings

| Finding | Source (link) |
| ------- | ------------- |
| The audience is large and growing: 7.3 million students studied abroad in 2023, three times as many as in 2000.     | [UNESCO IESALC, 2026](https://hepo.iesalc.unesco.org/pc/page/content/202606_HEPO_New/)           |
| They want the language: 73.5% named learning or improving a foreign language as a motivation, in a report on Erasmus+ participants.     | [Il Sole 24 Ore, on the European Commission's Participant Report](https://en.ilsole24ore.com/art/95-per-cent-of-university-students-promote-erasmus-AI68dVvC)           |
| Many stay outside local life: almost 40% of 454 non-native English-speaking international students in the US had no close American friends.     | [Gareis (2012), cited in a paper hosted by James Madison University](https://www.jmu.edu/global/isss/resources/global-campus-toolkit/files/why-do-intl-students.pdf)           |

## Task 4: Ideation

**One or two successful competitors** (with one, delete the second row):

| Competitor | Mission statement or description of its service |
| ---------- | ----------------------------------------------- |
| Duolingo        | Mission: "develop the best education in the world and make it universally available". Short, game-like lessons, with 64.9 million daily active users in Q3 2026. ([shareholder letter](https://www.sec.gov/Archives/edgar/data/0001562088/000162828026069474/q3fy26duolingo9-30x26share.htm))                                             |
| Speak        | An app for practicing spoken conversation with an AI tutor, so that learners do not need a live one. ([company page](https://speak.com/jobs))                                             |

**Three ideas from the operators:**

| Operator       | Idea |
| -------------- | ---- |
| Generalization | "Practicing conversation" becomes "taking part in local life". Local Life: finds clubs and events that suit your level, and teaches you the language for each one before you go.  |
| Specification  | "Practicing conversation" becomes "practicing the conversation you have today". Ten Minutes Before: you say where you are going, and rehearse that exact conversation by voice on the way.  |
| Analogy        | Borrowed from the gym, where a spotter steps in only when the weight is too heavy. Spotter: a local student joins your real errand and helps only when you get stuck.  |

**Three technological trends, and an idea from each:**

| Trend | Idea |
| ----- | ---- |
| Real-time voice AI is becoming cheap and natural   | Evening Debrief: a two-minute voice call each evening, where you retell a conversation that went badly and learn what you could have said.  |
| Phone AI can understand images   | Street Lessons: photograph a sign, letter or menu, and get a one-minute lesson from it instead of only a translation.  |
| AI agents can work with personal apps, with permission   | Calendar Coach: reads tomorrow's calendar and prepares the phrases for each event the night before.  |

**Three value columns for scoring the ideas:**

1. User need: how directly it helps with real daily conversations.
2. Feasibility: how easily a small team could build a first version in a few weeks.
3. Differentiation: how different it is from Duolingo and Speak.

**The six ideas, scored from 1 to 3:**

| Idea | Value 1 | Value 2 | Value 3 | Total |
| ---- | ------- | ------- | ------- | ----- |
| Ten Minutes Before  | 3     | 3     | 2     | 8   |
| Local Life  | 3     | 1     | 3     | 7   |
| Calendar Coach  | 2     | 2     | 3     | 7   |
| Evening Debrief  | 2     | 3     | 2     | 7   |
| Spotter  | 3     | 1     | 2     | 6   |
| Street Lessons  | 2     | 3     | 1     | 6   |

**The idea we chose:** Ten Minutes Before: a voice rehearsal of the real conversation you are about to have.

**MVP proposal:** A mobile web app for one language and one city (German in Berlin), with five situations: landlord, doctor, registration office, shop and party. The user picks a situation and adds one sentence of detail. The app gives five key phrases, plays the other person in a three-minute voice role-play with one unexpected follow-up question, and ends with a one-screen cheat sheet. Later it asks one question: "Did you have the conversation, and did you stay in German?" We would test it with 20 exchange students for four weeks. The MVP leaves out courses, streaks, more languages and calendar access.

## Task 5: SWOT analysis (if you have time)

|              | Helps the idea                                  | Hurts the idea                               |
| ------------ | ----------------------------------------------- | -------------------------------------------- |
| **Internal** | **Strengths**<br>1. Useful the same day, because it prepares a conversation that is really about to happen.<br>2. Short sessions fit the gaps in a student's day.<br>3. Measures real conversations, not only time in the app.     | **Weaknesses**<br>1. Users must remember to open it before the conversation.<br>2. Isolated situations do not build grammar in a systematic way.<br>3. Success is self-reported, so our main metric may be inaccurate. |
| **External** | **Opportunities**<br>1. Universities could offer it to incoming students at orientation.<br>2. Falling voice AI costs make free practice affordable.<br>3. The same product could later serve professionals who relocate. | **Threats**<br>1. Duolingo, Speak or a general AI assistant could add the same feature.<br>2. Live translation may reduce the motivation to learn.<br>3. Students leave after a semester or two, so users must constantly be replaced.    |

## Task 6: Elevator pitch (if you have time)

1. **Who is our audience?** Students who spend a semester or more abroad, study in English, and live in a city that speaks another language. 7.3 million students studied abroad in 2023.

2. **What is the key need we aim to address?** They are surrounded by the language but avoid using it, because they are afraid of getting stuck. So they stay in an English-speaking bubble.

3. **What is our vision for a solution?** Nobody abroad should walk into an important conversation unprepared. You rehearse the real conversation just before you have it, and then you go and have it.

4. **What is our MVP proposal?** A mobile web app for German in Berlin with five everyday situations. Each has five key phrases, a three-minute voice role-play and a cheat sheet, and we would test it with 20 exchange students for four weeks.

5. **What are our success metrics?** Real conversations per user per week comes first, followed by week-4 retention and paid conversion. Our three-year goal is 73,000 users, which is 1% of students abroad.
