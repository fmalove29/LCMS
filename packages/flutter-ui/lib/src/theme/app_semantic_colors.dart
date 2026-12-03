import 'package:flutter/material.dart';

import '../foundations/app_tokens.g.dart';

@immutable
class AppSemanticColors extends ThemeExtension<AppSemanticColors> {
  const AppSemanticColors({
    required this.foregrounds,
    required this.backgrounds,
  });
  final Map<String, Color> foregrounds;
  final Map<String, Color> backgrounds;

  factory AppSemanticColors.forBrightness(Brightness brightness) {
    final dark = brightness == Brightness.dark;
    return AppSemanticColors(
      foregrounds: {
        'success': dark
            ? AppTokens.themeDarkSuccessForeground
            : AppTokens.themeLightSuccessForeground,
        'warning': dark
            ? AppTokens.themeDarkWarningForeground
            : AppTokens.themeLightWarningForeground,
        'danger': dark
            ? AppTokens.themeDarkDangerForeground
            : AppTokens.themeLightDangerForeground,
        'information': dark
            ? AppTokens.themeDarkInformationForeground
            : AppTokens.themeLightInformationForeground,
        'neutral': dark
            ? AppTokens.themeDarkNeutralForeground
            : AppTokens.themeLightNeutralForeground,
      },
      backgrounds: {
        'success': dark
            ? AppTokens.themeDarkSuccessBackground
            : AppTokens.themeLightSuccessBackground,
        'warning': dark
            ? AppTokens.themeDarkWarningBackground
            : AppTokens.themeLightWarningBackground,
        'danger': dark
            ? AppTokens.themeDarkDangerBackground
            : AppTokens.themeLightDangerBackground,
        'information': dark
            ? AppTokens.themeDarkInformationBackground
            : AppTokens.themeLightInformationBackground,
        'neutral': dark
            ? AppTokens.themeDarkNeutralBackground
            : AppTokens.themeLightNeutralBackground,
      },
    );
  }

  @override
  AppSemanticColors copyWith({
    Map<String, Color>? foregrounds,
    Map<String, Color>? backgrounds,
  }) => AppSemanticColors(
    foregrounds: foregrounds ?? this.foregrounds,
    backgrounds: backgrounds ?? this.backgrounds,
  );

  @override
  AppSemanticColors lerp(covariant AppSemanticColors? other, double t) {
    if (other == null) return this;
    return AppSemanticColors(
      foregrounds: {
        for (final key in foregrounds.keys)
          key: Color.lerp(foregrounds[key], other.foregrounds[key], t)!,
      },
      backgrounds: {
        for (final key in backgrounds.keys)
          key: Color.lerp(backgrounds[key], other.backgrounds[key], t)!,
      },
    );
  }
}
