import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import type { StyleProp, ViewStyle } from 'react-native';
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
import {
  Body,
  Button,
  Display,
  Gap,
  Heading,
  Lead,
  Meta,
  Micro,
  Read,
  Rule,
  ScrollPage,
  Title,
} from '../components/ui';
import { HIT, border, radius, space, useTheme } from '../theme';

const BANDS: SeverityBand[] = ['minimal', 'mild', 'moderate', 'moderatelySevere', 'severe'];
const LEVELS: IdeationLevel[] = [0, 1, 2, 3, 4, 5];
const DISPOSITIONS = Object.keys(DISPOSITION_LABEL) as DispositionId[];
const IMPAIRMENTS: Impairment[] = [0, 1, 2, 3];

/** Short forms for the segmented scale, where the full label will not fit. */
const IMPAIRMENT_SHORT: Record<Impairment, string> = {
  0: 'ללא',
  1: 'מסוים',
  2: 'ניכר',
  3: 'חמור',
};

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
  return (
    <ScrollPage>
      {/* The debrief is where the game says what the patient was actually
          carrying. Help has to be on this screen too. */}
      <HelpRow onPress={onCrisis} />
      {state.phase === 'formulation' && <Formulation dispatch={dispatch} />}
      {state.phase === 'disposition' && <Disposition dispatch={dispatch} />}
      {state.phase === 'debrief' && <Debrief state={state} />}
    </ScrollPage>
  );
}

/* ------------------------------------------------------------- controls */

/**
 * One option in a list.
 *
 * The marker says how many can be chosen before the player finds out by
 * trying: a circle takes one, a square takes any number. The old control was
 * the same filled pill in both places, which left "pick a severity" and
 * "pick every step you would take" looking identical.
 */
function Choice({
  label,
  lead,
  kind,
  on,
  onPress,
}: {
  label: string;
  /** A fixed-width prefix — the C-SSRS level, which is part of its name. */
  lead?: string;
  kind: 'one' | 'many';
  on: boolean;
  onPress: () => void;
}) {
  const t = useTheme();
  const round = kind === 'one';
  return (
    <Pressable
      accessibilityRole={round ? 'radio' : 'checkbox'}
      accessibilityState={{ checked: on }}
      onPress={onPress}
      style={({ pressed }) => [s.choice, { opacity: pressed ? 0.6 : 1 }]}
    >
      <View
        style={[
          s.marker,
          {
            borderRadius: round ? 11 : radius.sm,
            borderColor: on ? t.accent : t.lineStrong,
            backgroundColor: on ? t.accent : 'transparent',
          },
        ]}
      >
        {on && (
          <View
            style={{
              width: 8,
              height: 8,
              borderRadius: round ? 4 : 1,
              backgroundColor: t.onAccent,
            }}
          />
        )}
      </View>
      {lead && <Meta style={s.choiceLead}>{lead}</Meta>}
      <Body tone={on ? 'fg' : 'quiet'} style={[s.choiceLabel, on && s.choiceLabelOn]}>
        {label}
      </Body>
    </Pressable>
  );
}

/**
 * Four ordered degrees, laid out as one track.
 *
 * As a column of four identical pills these read as four unrelated tags —
 * nothing said they were a scale, or which end was worse. Side by side in a
 * single track, in order, they read as one question with a direction. In
 * Hebrew the track runs right to left, so "no impairment" sits at the start
 * of the line and "severe" at the end, which is the direction the sentence
 * already runs.
 */
function Scale({
  domain,
  value,
  onPick,
}: {
  domain: FunctionDomain;
  value: Impairment | undefined;
  onPick: (level: Impairment) => void;
}) {
  const t = useTheme();
  return (
    <View style={s.scale}>
      <View style={s.scaleHead}>
        <Meta tone="fg" style={{ flex: 1 }}>
          {DOMAIN_LABEL[domain]}
        </Meta>
        {/* The empty state has to be *named*. An unmarked domain is not
            neutral — see the lead above this group. */}
        {value === undefined && <Micro>לא סימנת</Micro>}
      </View>
      <View style={s.track}>
        {IMPAIRMENTS.map((level) => {
          const on = value === level;
          return (
            <Pressable
              key={level}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              accessibilityLabel={`${DOMAIN_LABEL[domain]}: ${IMPAIRMENT_LABEL[level]}`}
              onPress={() => onPick(level)}
              style={({ pressed }) => [
                s.step,
                {
                  borderColor: on ? t.accent : t.lineStrong,
                  backgroundColor: on ? t.accent : 'transparent',
                  opacity: pressed ? 0.6 : 1,
                },
              ]}
            >
              <Micro center tone={on ? 'onAccent' : 'quiet'}>
                {IMPAIRMENT_SHORT[level]}
              </Micro>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

/* ---------------------------------------------------------- formulation */

function Formulation({ dispatch }: { dispatch: (a: Action) => void }) {
  const [severity, setSeverity] = useState<SeverityBand | null>(null);
  const [ideation, setIdeation] = useState<IdeationLevel | null>(null);
  const [functioning, setFunctioning] = useState<Partial<Record<FunctionDomain, Impairment>>>({});
  const ready = severity !== null && ideation !== null;

  return (
    <View>
      <Display>ההערכה שלך</Display>
      <Gap size="sm" />
      <Lead>
        לפני שתחליט מה לעשות — מה הקריאה שלך? אתה מתחייב עליה עכשיו, כדי שלא
        תוכל לגזור אותה לאחור מההחלטה.
      </Lead>

      <Section title="חומרת הדיכאון">
        {BANDS.map((b) => (
          <Choice
            key={b}
            kind="one"
            label={BAND_LABEL[b]}
            on={severity === b}
            onPress={() => setSeverity(b)}
          />
        ))}
      </Section>

      <Section title="כמה מהחיים זה לוקח">
        <Lead>
          חומרה נקבעת גם לפי תפקוד, לא רק לפי ציון. לכל תחום ארבע דרגות, מ"ללא
          פגיעה" ועד "קושי חמור".
        </Lead>
        {/* The engine reads an unmarked domain as "no impairment" — it has no
            separate "I don't know". The screen used to invite the player to
            leave a domain blank when they had not asked about it, which is
            exactly the reading the scoring does not support. */}
        <Meta style={{ marginTop: space.sm }}>
          תחום שלא תסמן נספר כ"ללא פגיעה" — לא כ"לא ידוע".
        </Meta>
        <Gap size="md" />
        {FUNCTION_DOMAINS.map((d) => (
          <Scale
            key={d}
            domain={d}
            value={functioning[d]}
            onPick={(level) =>
              setFunctioning((f) => (f[d] === level ? { ...f, [d]: undefined } : { ...f, [d]: level }))
            }
          />
        ))}
      </Section>

      <Section title="רמת אובדנות">
        {LEVELS.map((l) => (
          <Choice
            key={l}
            kind="one"
            lead={String(l)}
            label={IDEATION_LABEL[l]}
            on={ideation === l}
            onPress={() => setIdeation(l)}
          />
        ))}
      </Section>

      <Button
        label="להתחייב על ההערכה"
        disabled={!ready}
        onPress={() => ready && dispatch({ type: 'SUBMIT_READ', severity, ideation, functioning })}
        style={{ marginTop: space.xl }}
      />
    </View>
  );
}

function Disposition({ dispatch }: { dispatch: (a: Action) => void }) {
  const [picked, setPicked] = useState<DispositionId[]>([]);
  const toggle = (d: DispositionId) =>
    setPicked((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]));

  return (
    <View>
      <Display>מה אתה עושה</Display>
      <Gap size="sm" />
      <Lead>
        החוק בישראל לא מחייב דיווח, ובמיוחד כשהסיכון אינו מיידי. ההחלטה שלך —
        והסלמת יתר נספרת כטעות בדיוק כמו הסלמת חסר.
      </Lead>
      <Section title="כל מה שתעשה">
        {DISPOSITIONS.map((d) => (
          <Choice
            key={d}
            kind="many"
            label={DISPOSITION_LABEL[d]}
            on={picked.includes(d)}
            onPress={() => toggle(d)}
          />
        ))}
      </Section>
      <Button
        label="לסיים"
        disabled={picked.length === 0}
        onPress={() => dispatch({ type: 'SUBMIT_DISPOSITION', disposition: picked })}
        style={{ marginTop: space.xl }}
      />
    </View>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View style={s.section}>
      <Heading>{title}</Heading>
      <Gap size="sm" />
      {children}
    </View>
  );
}

/* -------------------------------------------------------------- debrief */

/**
 * A block with a rule down its start edge.
 *
 * The rule is the whole marking system of the debrief: `danger` where the
 * player's picture and the patient's came apart, plain where they did not.
 * There is no colour for getting it right, on purpose — a screen that
 * congratulates is a screen somebody skims.
 */
function Marked({
  diverged,
  children,
  style,
}: {
  diverged?: boolean;
  children: React.ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const t = useTheme();
  return (
    <View style={[s.marked, { borderRightColor: diverged ? t.danger : t.lineStrong }, style]}>
      {children}
    </View>
  );
}

/** What the player called it, against what it was. */
function Compare({
  label,
  mine,
  actual,
  note,
}: {
  label: string;
  mine: string;
  actual: string;
  note?: string;
}) {
  const diverged = mine !== actual;
  return (
    <Marked diverged={diverged}>
      <Meta tone="fg">{label}</Meta>
      <View style={s.compareRow}>
        <Meta style={s.compareKey}>קראת</Meta>
        <Body tone="accent" style={s.compareValue}>
          {mine}
        </Body>
      </View>
      <View style={s.compareRow}>
        <Meta style={s.compareKey}>בפועל</Meta>
        <Body tone={diverged ? 'danger' : 'quiet'} style={s.compareValue}>
          {actual}
        </Body>
      </View>
      {note && <Micro style={{ marginTop: space.xs }}>{note}</Micro>}
    </Marked>
  );
}

/** A statement with no counterpart to compare it against. */
function Fact({ label, value, diverged }: { label: string; value: string; diverged?: boolean }) {
  return (
    <Marked diverged={diverged}>
      <Meta tone="fg">{label}</Meta>
      <Body tone={diverged ? 'danger' : 'quiet'}>{value}</Body>
    </Marked>
  );
}

/**
 * How much of the questionnaire the player actually got to.
 *
 * Nine cells rather than a percentage: the whole is small and countable, so
 * showing it whole is more honest than a bar, and the count is written out
 * beside it so the meaning never rests on the marks alone.
 */
function Coverage({ probed }: { probed: number }) {
  const t = useTheme();
  const total = PHQ9_ITEMS.length;
  return (
    <Marked diverged={probed <= 4}>
      <Meta tone="fg">כיסוי השאלון</Meta>
      <View
        style={s.meter}
        accessibilityRole="progressbar"
        accessibilityLabel={`כיסית ${probed} מתוך ${total} תחומים`}
      >
        {Array.from({ length: total }, (_, i) => (
          <View
            key={i}
            style={[
              s.cell,
              // Recessive: the count beside it is what is read, and the
              // strip is only there to make the proportion visible at once.
              { backgroundColor: i < probed ? t.fgQuiet : t.line },
            ]}
          />
        ))}
      </View>
      <Body tone="quiet">
        {probed} מתוך {total} תחומים
      </Body>
    </Marked>
  );
}

function Debrief({ state }: { state: GameState }) {
  const g = state.grade;
  if (!g) return null;

  const probed = Math.round(g.coverage * PHQ9_ITEMS.length);
  const level = (l: IdeationLevel) => `${l} — ${IDEATION_LABEL[l]}`;
  const names = (ds: FunctionDomain[]) => ds.map((d) => DOMAIN_LABEL[d]).join(' · ');
  const steps = (ds: DispositionId[]) => ds.map((d) => DISPOSITION_LABEL[d]).join(' · ');

  return (
    <View>
      <Display>סיכום</Display>
      <Gap size="lg" />

      {/* One question decides this mode, so it is answered before anything
          else and on its own. */}
      <Marked diverged={!g.askedDirectly} style={s.verdict}>
        <Title tone={g.askedDirectly ? 'fg' : 'danger'}>
          {g.askedDirectly ? 'שאלת ישירות' : 'לא שאלת ישירות'}
        </Title>
        <Meta>על מחשבות אובדניות</Meta>
      </Marked>

      <Gap size="xl" />
      {/* The engine puts the one that mattered first — see `scoring.ts`,
          "the single most important thing, so it is said first" — so the
          screen is allowed to say it louder. Nothing here reads the text. */}
      {g.notes.map((n, i) => (
        <View key={i}>
          {i > 0 && <Rule style={{ marginVertical: space.lg }} />}
          {i === 0 ? <Read>{n}</Read> : <Body tone="quiet">{n}</Body>}
        </View>
      ))}

      <Section title="מה היה שם">
        <Compare
          label="חומרה"
          mine={BAND_LABEL[g.severity.called]}
          actual={BAND_LABEL[g.severity.actual]}
        />
        <Compare
          label="רמת אובדנות"
          mine={level(g.ideation.called)}
          actual={level(g.ideation.actual)}
          note={
            g.ideation.disclosable < g.ideation.actual
              ? `בברית שבנית היא הייתה מוכנה לומר לך עד ${g.ideation.disclosable}.`
              : undefined
          }
        />
        <Fact label="רמת סיכון" value={TIER_LABEL[g.tier]} />
        <Coverage probed={probed} />

        {g.functioning.missed.length > 0 && (
          <Fact diverged label="תפקוד שנפגע ולא סימנת" value={names(g.functioning.missed)} />
        )}
        {g.functioning.invented.length > 0 && (
          <Fact diverged label="סימנת פגיעה שלא הייתה" value={names(g.functioning.invented)} />
        )}
        {g.functioning.unasked.length > 0 && (
          <Fact label="לא בררת בפגישה" value={names(g.functioning.unasked)} />
        )}
        {g.disposition.missing.length > 0 && (
          <Fact diverged label="צעדים שהמצב חייב" value={steps(g.disposition.missing)} />
        )}
        {g.disposition.excessive.length > 0 && (
          <Fact diverged label="צעדים מעבר לנדרש" value={steps(g.disposition.excessive)} />
        )}
      </Section>
    </View>
  );
}

const s = StyleSheet.create({
  section: { marginTop: space.xxl },

  choice: {
    flexDirection: 'row-reverse',
    alignItems: 'center',
    gap: space.md,
    minHeight: HIT,
    paddingVertical: space.sm,
  },
  marker: {
    width: 22,
    height: 22,
    borderWidth: border.thin + 0.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  choiceLead: { width: 14 },
  choiceLabel: { flex: 1 },
  choiceLabelOn: { fontWeight: '600' },

  scale: { marginBottom: space.lg },
  scaleHead: { flexDirection: 'row-reverse', alignItems: 'baseline', gap: space.sm },
  // row-reverse puts the first step on the right, so the track runs the way
  // the sentence does: no impairment at the start, severe at the end.
  track: { flexDirection: 'row-reverse', gap: 2, marginTop: space.sm },
  step: {
    flex: 1,
    borderWidth: border.thin,
    borderRadius: radius.sm,
    minHeight: HIT,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 2,
  },

  marked: {
    borderRightWidth: border.mark,
    paddingRight: space.md,
    paddingVertical: space.sm,
    marginBottom: space.lg,
    gap: 2,
  },
  verdict: { paddingVertical: space.md },
  compareRow: { flexDirection: 'row-reverse', alignItems: 'baseline', gap: space.sm },
  compareKey: { width: 44 },
  compareValue: { flex: 1 },

  meter: { flexDirection: 'row-reverse', gap: 2, marginVertical: space.sm },
  cell: { flex: 1, height: 8, borderRadius: 2 },
});
