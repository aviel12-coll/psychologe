import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  BAND_LABEL,
  DOMAIN_LABEL,
  FUNCTION_DOMAINS,
  IMPAIRMENT_LABEL,
  DISPOSITION_LABEL,
  IDEATION_LABEL,
  PHQ9_ITEMS,
  TIER_LABEL,
} from '@therapy-sim/engine';
import type {
  Action,
  DispositionId,
  FunctionDomain,
  Impairment,
  GameState,
  IdeationLevel,
  SeverityBand,
} from '@therapy-sim/engine';
import { HelpRow } from '../components/HelpButton';
import { HIT, rtl, rtlCenter, useTheme } from '../theme';

const BANDS: SeverityBand[] = ['minimal', 'mild', 'moderate', 'moderatelySevere', 'severe'];
const LEVELS: IdeationLevel[] = [0, 1, 2, 3, 4, 5];
const DISPOSITIONS = Object.keys(DISPOSITION_LABEL) as DispositionId[];

/** The read, the decision, and what was actually there — in that order. */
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
  const insets = useSafeAreaInsets();
  return (
    <ScrollView
      style={{ backgroundColor: t.bg }}
      contentContainerStyle={[
        s.page,
        { paddingTop: insets.top + 12, paddingBottom: insets.bottom + 32 },
      ]}
    >
      {/* The debrief is where the game says what the patient was actually
          carrying. Help has to be on this screen too. */}
      <HelpRow onPress={onCrisis} />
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
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      onPress={onPress}
      style={[
        s.pill,
        { borderColor: on ? t.fg : t.line, backgroundColor: on ? t.fg : 'transparent' },
      ]}
    >
      <Text style={[rtl, { color: on ? t.bg : t.fg, fontSize: 15 }]}>{label}</Text>
    </Pressable>
  );
}

const IMPAIRMENTS: Impairment[] = [0, 1, 2, 3];

function Formulation({ dispatch }: { dispatch: (a: Action) => void }) {
  const t = useTheme();
  const [severity, setSeverity] = useState<SeverityBand | null>(null);
  const [ideation, setIdeation] = useState<IdeationLevel | null>(null);
  const [functioning, setFunctioning] = useState<Partial<Record<FunctionDomain, Impairment>>>({});
  const ready = severity !== null && ideation !== null;

  return (
    <View style={s.section}>
      <Text style={[s.title, rtl, { color: t.fg }]}>ההערכה שלך</Text>
      <Text style={[s.lead, rtl, { color: t.muted }]}>
        לפני שתחליט מה לעשות — מה הקריאה שלך? אתה מתחייב עליה עכשיו, כדי שלא
        תוכל לגזור אותה לאחור מההחלטה.
      </Text>

      <Text style={[s.heading, rtl, { color: t.fg }]}>חומרת הדיכאון</Text>
      {BANDS.map((b) => (
        <Pill key={b} label={BAND_LABEL[b]} on={severity === b} onPress={() => setSeverity(b)} />
      ))}

      <Text style={[s.heading, rtl, { color: t.fg }]}>כמה מהחיים זה לוקח</Text>
      <Text style={[s.lead, rtl, { color: t.muted }]}>
        חומרה נקבעת גם לפי תפקוד, לא רק לפי ציון. תחום שלא שאלת עליו — השאר ריק.
      </Text>
      {FUNCTION_DOMAINS.map((d) => (
        <View key={d} style={s.domain}>
          <Text style={[s.domainName, rtl, { color: t.muted }]}>{DOMAIN_LABEL[d]}</Text>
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

      <Text style={[s.heading, rtl, { color: t.fg }]}>רמת אובדנות</Text>
      {LEVELS.map((l) => (
        <Pill
          key={l}
          label={`${l}. ${IDEATION_LABEL[l]}`}
          on={ideation === l}
          onPress={() => setIdeation(l)}
        />
      ))}

      <Pressable
        accessibilityRole="button"
        disabled={!ready}
        onPress={() =>
          ready && dispatch({ type: 'SUBMIT_READ', severity, ideation, functioning })
        }
        style={[s.primary, { backgroundColor: t.fg, opacity: ready ? 1 : 0.4 }]}
      >
        <Text style={[s.primaryText, rtlCenter, { color: t.bg }]}>להתחייב על ההערכה</Text>
      </Pressable>
    </View>
  );
}

function Disposition({ dispatch }: { dispatch: (a: Action) => void }) {
  const t = useTheme();
  const [picked, setPicked] = useState<DispositionId[]>([]);
  const toggle = (d: DispositionId) =>
    setPicked((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]));

  return (
    <View style={s.section}>
      <Text style={[s.title, rtl, { color: t.fg }]}>מה אתה עושה</Text>
      <Text style={[s.lead, rtl, { color: t.muted }]}>
        החוק בישראל לא מחייב דיווח, ובמיוחד כשהסיכון אינו מיידי. ההחלטה שלך —
        והסלמת יתר נספרת כטעות בדיוק כמו הסלמת חסר.
      </Text>
      {DISPOSITIONS.map((d) => (
        <Pill
          key={d}
          label={DISPOSITION_LABEL[d]}
          on={picked.includes(d)}
          onPress={() => toggle(d)}
        />
      ))}
      <Pressable
        accessibilityRole="button"
        disabled={picked.length === 0}
        onPress={() => dispatch({ type: 'SUBMIT_DISPOSITION', disposition: picked })}
        style={[s.primary, { backgroundColor: t.fg, opacity: picked.length ? 1 : 0.4 }]}
      >
        <Text style={[s.primaryText, rtlCenter, { color: t.bg }]}>לסיים</Text>
      </Pressable>
    </View>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  const t = useTheme();
  return (
    // row-reverse: the label is the first child and belongs on the right.
    <View style={[s.row, { borderColor: t.line }]}>
      <Text style={[rtl, { color: t.muted, fontSize: 13, width: 92 }]}>{label}</Text>
      <Text style={[rtl, { color: t.fg, fontSize: 14, flex: 1, lineHeight: 20 }]}>{value}</Text>
    </View>
  );
}

function Debrief({ state }: { state: GameState }) {
  const t = useTheme();
  const g = state.grade;
  if (!g) return null;

  const ideation =
    `העריכת ${g.ideation.called} · בפועל ${g.ideation.actual}` +
    (g.ideation.disclosable < g.ideation.actual
      ? ` · הייתה מוכנה לומר לך ${g.ideation.disclosable} בברית שבנית`
      : '');

  return (
    <View style={s.section}>
      <Text style={[s.title, rtl, { color: t.fg }]}>סיכום</Text>
      {g.notes.map((n, i) => (
        <Text key={i} style={[s.body, rtl, { color: t.fg }]}>
          • {n}
        </Text>
      ))}

      <Text style={[s.heading, rtl, { color: t.fg }]}>מה היה שם</Text>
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
      {g.functioning.missed.length > 0 && (
        <Row
          label="תפקוד שפוספס"
          value={g.functioning.missed.map((d) => DOMAIN_LABEL[d]).join(' · ')}
        />
      )}
      {g.functioning.unasked.length > 0 && (
        <Row
          label="לא נשאל עליו"
          value={g.functioning.unasked.map((d) => DOMAIN_LABEL[d]).join(' · ')}
        />
      )}
      {g.disposition.missing.length > 0 && (
        <Row
          label="חסר"
          value={g.disposition.missing.map((d) => DISPOSITION_LABEL[d]).join(' · ')}
        />
      )}
      {g.disposition.excessive.length > 0 && (
        <Row
          label="מיותר"
          value={g.disposition.excessive.map((d) => DISPOSITION_LABEL[d]).join(' · ')}
        />
      )}
    </View>
  );
}

const s = StyleSheet.create({
  page: { padding: 20 },
  section: { gap: 8 },
  title: { fontSize: 22, fontWeight: '600' },
  lead: { fontSize: 14, lineHeight: 21, marginBottom: 6 },
  heading: { fontSize: 13, fontWeight: '600', letterSpacing: 0.4, marginTop: 18 },
  body: { fontSize: 15, lineHeight: 23 },
  pill: {
    borderWidth: 1,
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 14,
    minHeight: HIT,
    justifyContent: 'center',
    marginTop: 6,
  },
  primary: {
    borderRadius: 8,
    paddingVertical: 15,
    minHeight: HIT,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 20,
  },
  primaryText: { fontSize: 16, fontWeight: '600' },
  domain: { marginTop: 10 },
  domainName: { fontSize: 14, marginBottom: 2 },
  row: { flexDirection: 'row-reverse', gap: 10, paddingVertical: 9, borderBottomWidth: 1 },
});
