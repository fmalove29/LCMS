import 'package:flutter/material.dart';

import '../foundations/app_tokens.g.dart';
import 'app_semantic_colors.dart';

abstract final class AppTheme {
  static ThemeData get light => _build(Brightness.light);
  static ThemeData get dark => _build(Brightness.dark);

  static ThemeData _build(Brightness brightness) {
    final dark = brightness == Brightness.dark;
    final primary = dark
        ? AppTokens.themeDarkPrimary
        : AppTokens.themeLightPrimary;
    final text = dark
        ? AppTokens.themeDarkForeground
        : AppTokens.themeLightForeground;
    final muted = dark
        ? AppTokens.themeDarkSecondaryText
        : AppTokens.themeLightSecondaryText;
    final surface = dark
        ? AppTokens.themeDarkSurface
        : AppTokens.themeLightSurface;
    final border = dark
        ? AppTokens.themeDarkBorder
        : AppTokens.themeLightBorder;
    final input = dark
        ? AppTokens.themeDarkInputBorder
        : AppTokens.themeLightInputBorder;
    final scheme =
        ColorScheme.fromSeed(
          seedColor: primary,
          brightness: brightness,
        ).copyWith(
          primary: primary,
          onPrimary: dark
              ? AppTokens.themeDarkOnPrimary
              : AppTokens.themeLightOnPrimary,
          surface: surface,
          onSurface: text,
          onSurfaceVariant: muted,
          surfaceContainerHighest: dark
              ? AppTokens.themeDarkSurfaceMuted
              : AppTokens.themeLightSurfaceMuted,
          outline: input,
          outlineVariant: border,
          error: dark ? AppTokens.themeDarkDanger : AppTokens.themeLightDanger,
          onError: dark
              ? AppTokens.themeDarkOnDanger
              : AppTokens.themeLightOnDanger,
          errorContainer: dark
              ? AppTokens.themeDarkDangerSurface
              : AppTokens.themeLightDangerSurface,
          onErrorContainer: dark
              ? AppTokens.themeDarkDanger
              : AppTokens.themeLightDanger,
        );
    final base = ThemeData(
      useMaterial3: true,
      colorScheme: scheme,
      fontFamily: 'Inter',
      package: 'lendflow_ui',
    );
    return base.copyWith(
      extensions: [AppSemanticColors.forBrightness(brightness)],
      scaffoldBackgroundColor: dark
          ? AppTokens.themeDarkBackground
          : AppTokens.themeLightBackground,
      textTheme: base.textTheme.copyWith(
        headlineSmall: TextStyle(
          fontSize: AppTokens.typeTitleSize,
          height: AppTokens.typeTitleLine,
          fontWeight: AppTokens.typeTitleWeight,
          color: text,
        ),
        bodyMedium: TextStyle(
          fontSize: AppTokens.typeBodySize,
          height: AppTokens.typeBodyLine,
          color: text,
        ),
        bodyLarge: TextStyle(
          fontSize: AppTokens.typeReadingSize,
          height: AppTokens.typeReadingLine,
          color: text,
        ),
      ),
      appBarTheme: AppBarTheme(
        backgroundColor: surface,
        foregroundColor: text,
        elevation: 0,
        scrolledUnderElevation: 0,
      ),
      cardTheme: CardThemeData(
        color: surface,
        elevation: 0,
        margin: EdgeInsets.zero,
        shape: RoundedRectangleBorder(
          borderRadius: BorderRadius.circular(AppTokens.radiusCard),
          side: BorderSide(color: border),
        ),
      ),
      inputDecorationTheme: InputDecorationTheme(
        border: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppTokens.radiusControl),
        ),
        enabledBorder: OutlineInputBorder(
          borderRadius: BorderRadius.circular(AppTokens.radiusControl),
          borderSide: BorderSide(color: input),
        ),
      ),
      filledButtonTheme: FilledButtonThemeData(
        style: FilledButton.styleFrom(
          minimumSize: const Size(AppTokens.spacingS12, AppTokens.spacingS12),
          padding: const EdgeInsets.symmetric(
            horizontal: AppTokens.spacingS4,
            vertical: AppTokens.spacingS3,
          ),
          shape: RoundedRectangleBorder(
            borderRadius: BorderRadius.circular(AppTokens.radiusControl),
          ),
        ),
      ),
    );
  }
}
