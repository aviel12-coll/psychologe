import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BAND_LABEL,
  DISPOSITION_LABEL,
  disclosableNote,
  dispositionLabel,
  DOMAIN_LABEL,
  FUNCTION_DOMAINS,
  IDEATION_LABEL,
  IMPAIRMENT_LABEL,
  PHQ9_ITEMS,
  TIER_LABEL,
} from '@therapy-sim/engine';
import type {
  Action,
  DispositionId,
  FunctionDomain,
  GameState,
  IdeationLevel,
  Impairment,
  PatientCase,
  SeverityBand,
  Voice,
} from '@therapy-sim/engine';
import { HelpRow } from '../components/HelpButton';
import { Reveal } from '../components/Reveal';
import { rtl, useTheme, spacing, HIT } from '../theme';
import { Button } from '../components/Button';

const BANDS: SeverityBand[] = ['minimal', 'mild', 'moderate', 'moderatelySevere', 'severe'];
const LEVELS: IdeationLevel[] = [0, 1, 2, 3, 4, 5];
const DISPOSITIONS = Object.keys(DISPOSITION_LABEL) as DispositionId[];
const IMPAIRMENTS: Impairment[] = [0, 1, 2, 3];

/** The read, the decision, and what was actually there, in that order. */
export function Review({
  state,
  dispatch,
  onCrisis,
  patientCase,
}: {
  state: GameState;
  dispatch: (a: Action) => void;
  onCrisis: () => void;
  /**
   * The case itself, not just its id, because this screen says two kinds of
   * thing about the person in it: two of the disposition labels and the line
   * about what they would have told you are sentences in their grammatical
   * gender, and the reveal at the end needs the complaint a blind run
   * withheld. A renderer that guessed the gender is the bug this app had.
   */
  patientCase: PatientCase;
}) {
  const t = useTheme();
  const insets = useSafeAreaInsets();
  const voice: Voice = patientCase.voice ?? 'm';
  return (
    <ScrollView
      style={{ backgroundColor: t.bg }}
      contentContainerStyle={[
        s.page,
        { paddingTop: insets.top + spacing.xl, paddingBottom: insets.bottom + spacing.xxxl },
      ]}
    >
      <HelpRow onPress={onCrisis} />
      {state.phase === 'formulation' && <Formulation dispatch={dispatch} />}
      {state.phase === 'disposition' && <Disposition dispatch={dispatch} voice={voice} />}
      {state.phase === 'debrief' && (
        <>
          <Debrief state={state} voice={voice} />
          <Reveal state={state} patientCase={patientCase} />
        </>
      )}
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
          rtl,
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
  const [severity, setSeverity] = useState<SeverityBand | null>(null);
  const [ideation, setIdeation] = useState<IdeationLevel | null>(null);
  const [functioning, setFunctioning] = useState<Partial<Record<FunctionDomain, Impairment>>>({});
  const ready = severity !== null && ideation !== null;

  return (
    <View style={s.section}>
      <Text style={[t.type.title2, s.title, rtl, { color: t.fg }]}>ההערכה שלך</Text>
      <Text style={[t.type.subheadline, s.lead, rtl, { color: t.fgQuiet }]}>
        לפני שתחליט מה לעשות — מה הקריאה שלך? אתה מתחייב עליה עכשיו, כדי שלא
        תוכל לגזור אותה לאחור מההחלטה.
      </Text>

      <View style={s.formSection}>
        <Text style={[t.type.label, rtl, { color: t.fg }]}>חומרת הדיכאון</Text>
        {BANDS.map((b) => (
          <Pill key={b} label={BAND_LABEL[b]} on={severity === b} onPress={() => setSeverity(b)} />
        ))}
      </View>

      {/* The other axis. Both diagnostic systems rate severity on symptoms
          *and* on how much of a life the depression is taking, and a domain
          nobody asked about should stay blank rather than be guessed. */}
      <View style={s.formSection}>
        <Text style={[t.type.label, rtl, { color: t.fg }]}>כמה מהחיים זה לוקח</Text>
        <Text style={[t.type.subheadline, s.lead, rtl, { color: t.fgQuiet }]}>
          תחום שלא שאלת עליו — השאר ריק.
        </Text>
        {FUNCTION_DOMAINS.map((d) => (
          <View key={d} style={s.domain}>
            <Text style={[t.type.caption, s.domainName, rtl, { color: t.fgQuiet }]}>{DOMAIN_LABEL[d]}</Text>
            {IMPAIRMENTS.map((level) => (
              <Pill
                key={level}
                label={IMPAIRMENT_LABEL[level]}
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
        <Text style={[t.type.label, rtl, { color: t.fg }]}>רמת אובדנות</Text>
        {LEVELS.map((l) => (
          <Pill
            key={l}
            label={`${l}. ${IDEATION_LABEL[l]}`}
            on={ideation === l}
            onPress={() => setIdeation(l)}
          />
        ))}
      </View>

      <Button
        label="להתחייב על ההערכה"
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

function Disposition({ dispatch, voice }: { dispatch: (a: Action) => void; voice: Voice }) {
  const t = useTheme();
  const [picked, setPicked] = useState<DispositionId[]>([]);
  const toggle = (d: DispositionId) =>
    setPicked((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]));

  return (
    <View style={s.section}>
      <Text style={[t.type.title2, s.title, rtl, { color: t.fg }]}>מה אתה עושה</Text>
      <Text style={[t.type.subheadline, s.lead, rtl, { color: t.fgQuiet }]}>
        החוק בישראל לא מחייב דיווח, ובמיוחד כשהסיכון אינו מיידי. ההחלטה שלך —
        והסלמת יתר נספרת כטעות בדיוק כמו הסלמת חסר.
      </Text>
      <View style={s.formSection}>
        {DISPOSITIONS.map((d) => (
          <Pill
            key={d}
            label={dispositionLabel(d, voice)}
            on={picked.includes(d)}
            onPress={() => toggle(d)}
          />
        ))}
      </View>
      <Button
        label="לסיים"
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
  return (
    <View style={[s.row, { borderColor: t.line }]}>
      <Text style={[t.type.caption, rtl, { color: t.muted, width: 92 }]}>{label}</Text>
      <Text style={[t.type.subheadline, rtl, { color: t.fg, flex: 1 }]}>{value}</Text>
    </View>
  );
}

function Debrief({ state, voice }: { state: GameState; voice: Voice }) {
  const t = useTheme();
  const g = state.grade;
  if (!g) return null;

  // The sentence about what the patient would have said is the engine's,
  // not this screen's. Both apps used to write it themselves, both in the
  // feminine, and both told a player doing Yigal that היא הייתה מוכנה.
  const couldHaveSaid = disclosableNote(g, voice);
  const ideation =
    `העריכת ${g.ideation.called} · בפועל ${g.ideation.actual}` +
    (couldHaveSaid ? ` · ${couldHaveSaid}` : '');

  return (
    <View style={s.section}>
      <Text style={[t.type.title2, s.title, rtl, { color: t.fg }]}>סיכום</Text>
      {g.notes.length > 0 && (
        <View style={s.notesSection}>
          {g.notes.map((n, i) => (
            <Text key={i} style={[t.type.body, rtl, { color: t.fg }]}>
              • {n}
            </Text>
          ))}
        </View>
      )}

      <View style={s.formSection}>
        <Text style={[t.type.label, rtl, { color: t.fg }]}>מה היה שם</Text>
        <Row label="רמת סיכון" value={TIER_LABEL[g.tier]} />
        <Row
          label="חומרה"
          value={`העריכת ${BAND_LABEL[g.severity.called]} · בפועל ${BAND_LABEL[g.severity.actual]}`}
        />
        <Row label="אובדנות" value={ideation} />
        <Row
          label="כיסוי"
          value={`${Math.round(g.coverage * PHQ9_ITEMS.length)} מתוך ${PHQ9_ITEMS.length} תחומים`}
        />
        {g.disposition.missing.length > 0 && (
          <Row
            label="חסר"
            value={g.disposition.missing.map((d) => dispositionLabel(d, voice)).join(' · ')}
          />
        )}
        {g.disposition.excessive.length > 0 && (
          <Row
            label="מיותר"
            value={g.disposition.excessive.map((d) => dispositionLabel(d, voice)).join(' · ')}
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
    flexDirection: 'row-reverse',
    gap: spacing.md,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
  },
});
