import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

class DemoPreferences {
  const DemoPreferences({
    this.theme = ThemeMode.system,
    this.masked = false,
    this.notifications = true,
  });
  final ThemeMode theme;
  final bool masked, notifications;
}

class DemoPreferencesController extends Notifier<DemoPreferences> {
  @override
  DemoPreferences build() => const DemoPreferences();
  void setTheme(ThemeMode value) => state = DemoPreferences(
    theme: value,
    masked: state.masked,
    notifications: state.notifications,
  );
  void setMasked(bool value) => state = DemoPreferences(
    theme: state.theme,
    masked: value,
    notifications: state.notifications,
  );
  void setNotifications(bool value) => state = DemoPreferences(
    theme: state.theme,
    masked: state.masked,
    notifications: value,
  );
}

final demoPreferencesProvider =
    NotifierProvider<DemoPreferencesController, DemoPreferences>(
      DemoPreferencesController.new,
    );
