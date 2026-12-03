import 'dart:math' as math;

import 'package:flutter/material.dart';
import 'package:fl_chart/fl_chart.dart';

import '../components/app_components.dart';
import '../foundations/app_tokens.g.dart';

enum AppChartKind { line, area, bar, stacked, donut, sparkline }

class AppChartDatum {
  const AppChartDatum(this.label, this.expected, this.collected);
  final String label;
  final double expected, collected;
}

class AppChart extends StatelessWidget {
  const AppChart({
    super.key,
    required this.title,
    required this.data,
    this.kind = AppChartKind.area,
  });
  final String title;
  final List<AppChartDatum> data;
  final AppChartKind kind;
  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    final secondary = Theme.of(context).brightness == Brightness.dark
        ? AppTokens.themeDarkChart2
        : AppTokens.themeLightChart2;
    final maxValue =
        data.fold<double>(
          1,
          (max, item) => math.max(max, math.max(item.expected, item.collected)),
        ) *
        1.2;
    final titles = FlTitlesData(
      topTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
      rightTitles: const AxisTitles(sideTitles: SideTitles(showTitles: false)),
      bottomTitles: AxisTitles(
        sideTitles: SideTitles(
          showTitles: kind != AppChartKind.sparkline,
          reservedSize: 28,
          interval: 1,
          getTitlesWidget: (value, meta) => Padding(
            padding: const EdgeInsets.only(top: AppTokens.spacingS2),
            child: Text(
              value.toInt() >= 0 && value.toInt() < data.length
                  ? data[value.toInt()].label
                  : '',
              style: Theme.of(context).textTheme.labelSmall,
            ),
          ),
        ),
      ),
      leftTitles: AxisTitles(
        sideTitles: SideTitles(
          showTitles: kind != AppChartKind.sparkline,
          reservedSize: 48,
          getTitlesWidget: (value, meta) => Text(
            '₱${(value / 1000).round()}k',
            style: Theme.of(context).textTheme.labelSmall,
          ),
        ),
      ),
    );
    Widget graph;
    if (kind == AppChartKind.donut) {
      final palette = [colors.primary, secondary, colors.tertiary];
      graph = PieChart(
        PieChartData(
          centerSpaceRadius: 48,
          sectionsSpace: 4,
          sections: [
            for (var i = 0; i < data.length; i++)
              PieChartSectionData(
                value: data[i].collected,
                color: palette[i % palette.length],
                radius: 32,
                showTitle: false,
              ),
          ],
        ),
        duration: Duration.zero,
      );
    } else if (kind == AppChartKind.bar || kind == AppChartKind.stacked) {
      graph = BarChart(
        BarChartData(
          minY: 0,
          maxY: maxValue,
          titlesData: titles,
          borderData: FlBorderData(show: false),
          gridData: FlGridData(
            drawVerticalLine: false,
            getDrawingHorizontalLine: (_) =>
                FlLine(color: colors.outlineVariant, strokeWidth: 1),
          ),
          barGroups: [
            for (var i = 0; i < data.length; i++)
              BarChartGroupData(
                x: i,
                barRods: kind == AppChartKind.stacked
                    ? [
                        BarChartRodData(
                          toY: math.max(data[i].expected, data[i].collected),
                          width: 16,
                          rodStackItems: [
                            BarChartRodStackItem(
                              0,
                              data[i].collected,
                              colors.primary,
                            ),
                            if (data[i].expected > data[i].collected)
                              BarChartRodStackItem(
                                data[i].collected,
                                data[i].expected,
                                secondary,
                              ),
                          ],
                        ),
                      ]
                    : [
                        BarChartRodData(
                          toY: data[i].expected,
                          width: 10,
                          color: secondary,
                        ),
                        BarChartRodData(
                          toY: data[i].collected,
                          width: 10,
                          color: colors.primary,
                        ),
                      ],
              ),
          ],
        ),
        duration: Duration.zero,
      );
    } else {
      graph = LineChart(
        LineChartData(
          minX: 0,
          maxX: math.max(1, data.length - 1).toDouble(),
          minY: 0,
          maxY: maxValue,
          titlesData: titles,
          borderData: FlBorderData(show: false),
          gridData: FlGridData(
            drawVerticalLine: false,
            getDrawingHorizontalLine: (_) =>
                FlLine(color: colors.outlineVariant, strokeWidth: 1),
          ),
          lineBarsData: [
            LineChartBarData(
              spots: [
                for (var i = 0; i < data.length; i++)
                  FlSpot(i.toDouble(), data[i].expected),
              ],
              color: secondary,
              dashArray: [4, 4],
              barWidth: 2,
              dotData: const FlDotData(show: false),
            ),
            LineChartBarData(
              spots: [
                for (var i = 0; i < data.length; i++)
                  FlSpot(i.toDouble(), data[i].collected),
              ],
              color: colors.primary,
              barWidth: 2,
              dotData: const FlDotData(show: false),
              belowBarData: BarAreaData(
                show: kind == AppChartKind.area,
                color: colors.primary.withValues(alpha: .12),
              ),
            ),
          ],
        ),
        duration: Duration.zero,
      );
    }
    return AppCard(
      title: title,
      description: 'Synthetic demonstration amounts · PHP',
      child: Column(
        children: [
          Semantics(
            label:
                '$title. Expected and collected demonstration amounts. A text alternative follows.',
            child: SizedBox(
              height: AppTokens.componentChartHeight,
              child: graph,
            ),
          ),
          const SizedBox(height: AppTokens.spacingS3),
          Wrap(
            spacing: AppTokens.spacingS4,
            children: kind == AppChartKind.donut
                ? [
                    for (final item in data)
                      Text(
                        item.label,
                        style: Theme.of(context).textTheme.labelSmall,
                      ),
                  ]
                : [
                    Text(
                      kind == AppChartKind.stacked
                          ? '● Remaining expected'
                          : '● Expected',
                      style: TextStyle(
                        color: secondary,
                        fontSize: AppTokens.typeCaptionSize,
                      ),
                    ),
                    Text(
                      '● Collected',
                      style: TextStyle(
                        color: colors.primary,
                        fontSize: AppTokens.typeCaptionSize,
                      ),
                    ),
                  ],
          ),
          ExpansionTile(
            title: const Text('View chart data'),
            tilePadding: EdgeInsets.zero,
            children: [
              for (final item in data)
                ListTile(
                  contentPadding: EdgeInsets.zero,
                  title: Text(item.label),
                  subtitle: Text(
                    'Expected ₱${item.expected.toStringAsFixed(2)} · Collected ₱${item.collected.toStringAsFixed(2)}',
                  ),
                ),
            ],
          ),
        ],
      ),
    );
  }
}
