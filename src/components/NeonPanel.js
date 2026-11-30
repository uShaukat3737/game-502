// NeonPanel.js
// A glowing dark box with an optional label tab sitting on its top edge
// (like the "INSERT COIN" tab on the cards). Used for menus, seats and pop-ups.

import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { boxGlow, colors, fonts, radius } from '../theme';

export default function NeonPanel({ title, color = colors.primary, glow = true, style, children }) {
  return (
    <View style={[styles.wrap, title && styles.wrapWithTab]}>
      <View style={[styles.panel, { borderColor: color }, glow && boxGlow(color, 6), title && styles.panelWithTab, style]}>
        {children}
      </View>
      {title ? (
        <View style={[styles.tab, { borderColor: color }]}>
          <Text style={[styles.tabText, { color }]}>{title}</Text>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {},
  wrapWithTab: { paddingTop: 10 },
  panel: {
    backgroundColor: colors.bgAlt,
    borderWidth: 2,
    borderRadius: radius.lg,
    padding: 16,
  },
  panelWithTab: { paddingTop: 22 },
  tab: {
    position: 'absolute',
    top: 0,
    alignSelf: 'center',
    backgroundColor: colors.bg,
    borderWidth: 2,
    borderRadius: radius.sm,
    paddingHorizontal: 10,
    paddingVertical: 4,
  },
  tabText: { fontFamily: fonts.pixel, fontSize: 9, letterSpacing: 1 },
});
