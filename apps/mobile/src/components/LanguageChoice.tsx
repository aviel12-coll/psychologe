import { Pressable, StyleSheet, Text, View } from 'react-native';
import { LANGS, LANG_LABEL, setLang, useWords } from '../lang';
import type { Lang } from '../lang';
import { HIT, useTheme, spacing } from '../theme';

/**
 * The language switch.
 *
 * A pair of buttons rather than a dropdown or a toggle, because there are
 * two languages and there will be two: a picker with two options is a worse
 * control than two labels you can see at once. Each label is written in its
 * own language and is never translated, which is the convention every
 * bilingual interface uses for a reason: somebody who cannot read the
 * language the app is currently in has to be able to find the way out of it.
 *
 * Side by side rather than stacked like the theme rows it sits under. The
 * theme list is three rows of a label and a description; these are two
 * words with nothing to explain, and stacking them would make the screen
 * look like it had six preferences on it instead of two.
 *
 * Tapping changes one word in a store and nothing else. The run keeps
 * going: see the note in `lang.ts` about why that needs no work at all.
 *
 * ## `compact`
 *
 * The same control with the heading dropped and the pills sized to their
 * own words instead of splitting the width. It is for the two places that
 * are not a settings area: the top of the disclaimer, which is the gate on
 * every launch, and the session header, where a player must be able to
 * switch without leaving the hour they are in.
 *
 * What compact does *not* do is shrink the tap target. The web's compact
 * form is a size smaller; here the pills keep their 44pt height, because
 * `HIT` in `theme.ts` is a floor this app does not go under and a 32pt
 * control in a header is exactly the kind of thing that gets missed. Narrow
 * is the concession; short is not.
 */
export function LanguageChoice({ compact = false }: { compact?: boolean }) {
  const t = useTheme();
  const { ui, lang, dir, dirCenter, row } = useWords();
  // Smaller type in a header, where the two words are furniture beside a
  // name and a turn counter. The box around them stays 44pt either way.
  const size = compact ? t.type.callout : t.type.body;

  return (
    <View style={compact ? undefined : s.block}>
      {!compact && <Text style={[t.type.label, dir, { color: t.muted }]}>{ui('language')}</Text>}
      <View
        style={[s.pills, row]}
        accessibilityRole="radiogroup"
        accessibilityLabel={ui('languageA11y')}
      >
        {LANGS.map((id: Lang) => {
          const on = id === lang;
          return (
            <Pressable
              key={id}
              accessibilityRole="radio"
              accessibilityState={{ checked: on }}
              // iOS switches voice for the one word, so "עברית" sitting in
              // an English screen is read as Hebrew rather than spelled out
              // by an English voice. This is the native half of the web's
              // `lang` attribute on the same label.
              accessibilityLanguage={id}
              onPress={() => setLang(id)}
              style={({ pressed }) => [
                s.pill,
                compact ? s.pillCompact : s.pillWide,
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
                  dirCenter,
                  {
                    // `onAccent` rather than white: in dark mode the accent
                    // is a light teal and white on it is about 1.8:1.
                    color: on ? t.onAccent : t.fg,
                    ...size,
                    fontWeight: on ? t.type.headline.fontWeight : size.fontWeight,
                  },
                ]}
              >
                {LANG_LABEL[id]}
              </Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const s = StyleSheet.create({
  block: {
    marginTop: spacing.xl,
    gap: spacing.sm,
  },
  pills: {
    gap: spacing.sm,
  },
  pill: {
    borderWidth: 1,
    paddingVertical: spacing.md,
    minHeight: HIT,
    justifyContent: 'center',
  },
  /* In a settings block the pair splits the width, which is what makes two
     options read as the whole of the choice. */
  pillWide: {
    flex: 1,
    paddingHorizontal: spacing.base,
  },
  /* In a header or above a title the pair takes only the width of its own
     two words, so it does not read as the subject of the screen. */
  pillCompact: {
    paddingHorizontal: spacing.md,
  },
});
