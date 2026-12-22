import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BAND_LABEL,
  DISPOSITION_LABEL,
  DOMAIN_LABEL,
  FUNCTION_DOMAINS,
  IDEATION_LABEL,
  IMPAIRMENT_LABEL,
  PHQ9_ITEMS,
  TIER_LABEL,
  debriefNotes,
} from '@therapy-sim/engine';
import type {
  Action,
  DispositionId,
  FunctionDomain,
  GameState,
  IdeationLevel,
  Impairment,
  Lang,
  Localized,
  SeverityBand,
} from '@therapy-sim/engine';
import { HelpButton } from '../components/HelpButton';
import { LanguageChoice } from '../components/LanguageChoice';
import { useWords } from '../lang';
import { useTheme, spacing, HIT } from '../theme';
import { Button } from '../components/Button';

const BANDS: SeverityBand[] = ['minimal', 'mild', 'moderate', 'moderatelySevere', 'severe'];
const LEVELS: IdeationLevel[] = [0, 1, 2, 3, 4, 5];
const DISPOSITIONS = Object.keys(DISPOSITION_LABEL) as DispositionId[];
const IMPAIRMENTS: Impairment[] = [0, 1, 2, 3];

/*
 * The prose on this screen, which `UI` has keys for the headings of and not
 * the bodies. Local pairs until `ui.strings.ts` can take them; the web
 * build has the identical three paragraphs as bare Hebrew literals.
 *
 * The six label tables this screen reads out of the engine (`BAND_LABEL`,
 * `DOMAIN_LABEL`, `IMPAIRMENT_LABEL`, `IDEATION_LABEL`, `TIER_LABEL`,
 * `DISPOSITION_LABEL`) are pairs and are resolved with `txt` at the point
 * they are drawn. None of them is copied into this file: they are clinical
 * vocabulary the scoring reads as well as the screen, and a second
 * translation living on the phone would be the exact drift the shared
 * tables exist to prevent.
 */

const COMMIT_LEAD: Localized = {
  he:
    'לפני שתחליט מה לעשות, מה הקריאה שלך? אתה מתחייב עליה עכשיו, כדי שלא ' +
    'תוכל לגזור אותה לאחור מההחלטה.',
  en:
    'Before you decide what to do: what is your read? You commit to it now, ' +
    'so you cannot work it backwards from the decision.',
};

const LEAVE_BLANK: Localized = {
  he: 'תחום שלא שאלת עליו, השאר ריק.',
  en: 'Leave a domain you never asked about blank.',
};

const DECISION_LEAD: Localized = {
  he:
    'החוק בישראל לא מחייב דיווח, ובמיוחד כשהסיכון אינו מיידי. ההחלטה שלך, ' +
    'והסלמת יתר נספרת כטעות בדיוק כמו הסלמת חסר.',
  en:
    'Israeli law does not require reporting, least of all when the risk is ' +
    'not immediate. The decision is yours, and escalating too far counts as a ' +
    'mistake exactly as much as not escalating far enough.',
};

/**
 * "You called moderate, actually severe."
 *
 * A function and not a pair, because both halves are values and the order
 * of the two is not something a row should be deciding twice.
 */
function calledAgainstActual(called: string, actual: string, lang: Lang): string {
  return lang === 'he'
    ? `העריכת ${called} · בפועל ${actual}`
    : `You called ${called} · actually ${actual}`;
}

/** What the alliance would have bought, said only when it was not spent. */
function disclosableLine(level: number, lang: Lang): string {
  return lang === 'he'
    ? ` · הייתה מוכנה לומר לך ${level} בברית שבנית`
    : ` · at the alliance you built, they were willing to say ${level}`;
}

/** "Six of nine domains", the one count on the debrief. */
function coverageLine(covered: number, total: number, lang: Lang): string {
  return lang === 'he' ? `${covered} מתוך ${total} תחומים` : `${covered} of ${total} domains`;
}

/**
 * The read, the decision, and what was actually there, in that order.
 *
 * The bar at the top carries help and the language switch. These three
 * phases are still inside a run, the session header is not on screen for
 * them, and without the switch here a player in the middle of committing to
 * an assessment could only change language by abandoning it.
 */
export function Review({
  state,
  dispatch,
  onCrisis,
}: {
  state: GameState;
  dispatch: (a: Action) => void;
  onCrisis: () => void;
}) {
  const t = useTheme();
  const { row } = useWords();
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: t.bg }}
      contentContainerStyle={[
        s.page,
        { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xxxl },
      ]}
    >
      <View style={[s.topBar, row]}>
        <HelpButton onPress={onCrisis} />
        <LanguageChoice compact />
      </View>
      {state.phase === 'formulation' && <Formulation dispatch={dispatch} />}
      {state.phase === 'disposition' && <Disposition dispatch={dispatch} />}
      {state.phase === 'debrief' && <Debrief state={state} />}
    </ScrollView>
  );
}

function Pill({
  label,
  on,
  onPress,
}: {
  label: string;
  on: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const { dir } = useWords();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={({ pressed }) => [
        s.pill,
        {
          borderRadius: t.radius.md,
          borderColor: on ? t.accent : t.line,
          backgroundColor: on ? t.accent : t.surface,
          opacity: pressed ? 0.8 : 1,
        },
      ]}
    >
      <Text
        style={[
          dir,
          {
            // `onAccent`, not white: in dark mode the accent is a light
            // teal and white on it is about 1.8:1.
            color: on ? t.onAccent : t.fg,
            ...t.type.body,
            // The same borrowed weight the web's selected pill uses, and
            // from the same place. It was a literal '600' here, which is
            // the one kind of value this app is trying to stop having.
            fontWeight: on ? t.type.headline.fontWeight : t.type.body.fontWeight,
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

function Formulation({ dispatch }: { dispatch: (a: Action) => void }) {
  const t = useTheme();
  const { ui, txt, dir } = useWords();
  const [severity, setSeverity] = useState<SeverityBand | null>(null);
  const [ideation, setIdeation] = useState<IdeationLevel | null>(null);
  const [functioning, setFunctioning] = useState<Partial<Record<FunctionDomain, Impairment>>>({});
  const ready = severity !== null && ideation !== null;

  return (
    <View style={s.section}>
      <Text style={[t.type.title2, s.title, dir, { color: t.fg }]}>{ui('yourAssessment')}</Text>
      <Text style={[t.type.subheadline, s.lead, dir, { color: t.fgQuiet }]}>
        {txt(COMMIT_LEAD)}
      </Text>

      <View style={s.formSection}>
        <Text style={[t.type.label, dir, { color: t.fg }]}>{ui('depressionSeverity')}</Text>
        {BANDS.map((b) => (
          <Pill
            key={b}
            label={txt(BAND_LABEL[b])}
            on={severity === b}
            onPress={() => setSeverity(b)}
          />
        ))}
      </View>

      {/* The other axis. Both diagnostic systems rate severity on symptoms
          *and* on how much of a life the depression is taking, and a domain
          nobody asked about should stay blank rather than be guessed. */}
      <View style={s.formSection}>
        <Text style={[t.type.label, dir, { color: t.fg }]}>{ui('howMuchOfLife')}</Text>
        <Text style={[t.type.subheadline, s.lead, dir, { color: t.fgQuiet }]}>
          {txt(LEAVE_BLANK)}
        </Text>
        {FUNCTION_DOMAINS.map((d) => (
          <View key={d} style={s.domain}>
            <Text style={[t.type.caption, s.domainName, dir, { color: t.fgQuiet }]}>
              {txt(DOMAIN_LABEL[d])}
            </Text>
            {IMPAIRMENTS.map((level) => (
              <Pill
                key={level}
                label={txt(IMPAIRMENT_LABEL[level])}
                on={functioning[d] === level}
                onPress={() =>
                  setFunctioning((f) =>
                    f[d] === level ? { ...f, [d]: undefined } : { ...f, [d]: level },
                  )
                }
              />
            ))}
          </View>
        ))}
      </View>

      <View style={s.formSection}>
        <Text style={[t.type.label, dir, { color: t.fg }]}>{ui('suicidality')}</Text>
        {LEVELS.map((l) => (
          <Pill
            key={l}
            label={`${l}. ${txt(IDEATION_LABEL[l])}`}
            on={ideation === l}
            onPress={() => setIdeation(l)}
          />
        ))}
      </View>

      <Button
        label={ui('commitAssessment')}
        onPress={() =>
          ready && dispatch({ type: 'SUBMIT_READ', severity, ideation, functioning })
        }
        variant="primary"
        disabled={!ready}
        fullWidth
      />
    </View>
  );
}

function Disposition({ dispatch }: { dispatch: (a: Action) => void }) {
  const t = useTheme();
  const { ui, txt, dir } = useWords();
  const [picked, setPicked] = useState<DispositionId[]>([]);
  const toggle = (d: DispositionId) =>
    setPicked((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]));

  return (
    <View style={s.section}>
      <Text style={[t.type.title2, s.title, dir, { color: t.fg }]}>{ui('whatYouDo')}</Text>
      <Text style={[t.type.subheadline, s.lead, dir, { color: t.fgQuiet }]}>
        {txt(DECISION_LEAD)}
      </Text>
      <View style={s.formSection}>
        {DISPOSITIONS.map((d) => (
          <Pill
            key={d}
            label={txt(DISPOSITION_LABEL[d])}
            on={picked.includes(d)}
            onPress={() => toggle(d)}
          />
        ))}
      </View>
      <Button
        label={ui('finish')}
        onPress={() => dispatch({ type: 'SUBMIT_DISPOSITION', disposition: picked })}
        variant="primary"
        disabled={picked.length === 0}
        fullWidth
      />
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  const t = useTheme();
  const { dir, row } = useWords();
  return (
    <View style={[s.row, row, { borderColor: t.line }]}>
      {/* The 92pt measure is enough for every Hebrew label here and for most
          of the English ones; "Suicidality" and "Functioning you missed"
          wrap to two lines rather than being cut, which is the right
          failure but is still the one row on this screen that does not look
          designed in English. */}
      <Text style={[t.type.caption, dir, { color: t.muted, width: 92 }]}>{label}</Text>
      <Text style={[t.type.subheadline, dir, { color: t.fg, flex: 1 }]}>{value}</Text>
    </View>
  );
}

function Debrief({ state }: { state: GameState }) {
  const t = useTheme();
  const { lang, ui, txt, dir } = useWords();
  const g = state.grade;
  if (!g) return null;

  const ideation =
    calledAgainstActual(String(g.ideation.called), String(g.ideation.actual), lang) +
    (g.ideation.disclosable < g.ideation.actual
      ? disclosableLine(g.ideation.disclosable, lang)
      : '');

  return (
    <View style={s.section}>
      <Text style={[t.type.title2, s.title, dir, { color: t.fg }]}>{ui('summary')}</Text>
      {/* `debriefNotes` and not `g.notes`: the grade is stored in `GameState`
          as authored pairs so that a saved game opens in either language,
          and this is the one place that renders them. */}
      {g.notes.length > 0 && (
        <View style={s.notesSection}>
          {debriefNotes(g, lang).map((n, i) => (
            <Text key={i} style={[t.type.body, dir, { color: t.fg }]}>
              • {n}
            </Text>
          ))}
        </View>
      )}

      <View style={s.formSection}>
        <Text style={[t.type.label, dir, { color: t.fg }]}>{ui('whatWasThere')}</Text>
        <Row label={ui('riskShort')} value={txt(TIER_LABEL[g.tier])} />
        <Row
          label={ui('severity')}
          value={calledAgainstActual(
            txt(BAND_LABEL[g.severity.called]),
            txt(BAND_LABEL[g.severity.actual]),
            lang,
          )}
        />
        <Row label={ui('suicidalityShort')} value={ideation} />
        <Row
          label={ui('coverage')}
          value={coverageLine(
            Math.round(g.coverage * PHQ9_ITEMS.length),
            PHQ9_ITEMS.length,
            lang,
          )}
        />
        {g.disposition.missing.length > 0 && (
          <Row
            label={ui('missing')}
            value={g.disposition.missing.map((d) => txt(DISPOSITION_LABEL[d])).join(' · ')}
          />
        )}
        {g.disposition.excessive.length > 0 && (
          <Row
            label={ui('redundant')}
            value={g.disposition.excessive.map((d) => txt(DISPOSITION_LABEL[d])).join(' · ')}
          />
        )}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  page: {
    padding: spacing.lg,
  },
  /* Help at the edge the reader starts from, the switch at the other one.
     `flexDirection` comes from `useWords().row`. */
  topBar: {
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.sm,
  },
  section: {
    gap: spacing.base,
  },
  title: {
    marginBottom: spacing.xs,
  },
  lead: {
    marginBottom: spacing.sm,
  },
  domain: {
    marginTop: spacing.sm,
  },
  domainName: {
    marginBottom: spacing.xs,
  },
  formSection: {
    gap: spacing.sm,
    marginTop: spacing.md,
  },
  notesSection: {
    gap: spacing.xs,
  },
  pill: {
    borderWidth: 1,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    minHeight: HIT,
    justifyContent: 'center',
  },
  row: {
    /* `flexDirection` comes from `useWords().row`: the label leads the value
       in both languages, from opposite edges. */
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
});
