class RecentJourneySummary {
  const RecentJourneySummary({
    required this.id,
    required this.scheduledFor,
    required this.state,
    required this.circleId,
    required this.circleName,
    this.driverMarkedCompleteAt,
    this.worksiteName,
    this.workplaceName,
    this.meetingPointLabel,
  });

  final String id;
  final DateTime scheduledFor;
  final String state;
  final DateTime? driverMarkedCompleteAt;
  final String circleId;
  final String circleName;
  final String? worksiteName;
  final String? workplaceName;
  final String? meetingPointLabel;

  bool get isArchived => state == 'archived';
  bool get isCompleted => state == 'completed';

  String get statusLabel => isArchived
      ? 'Archived'
      : isCompleted
          ? 'Completed'
          : state;

  factory RecentJourneySummary.fromJson(Map<String, dynamic> json) =>
      RecentJourneySummary(
        id: json['id'] as String,
        scheduledFor:
            DateTime.tryParse(json['scheduledFor'] as String? ?? '') ??
                DateTime.fromMillisecondsSinceEpoch(0, isUtc: true),
        state: json['state'] as String? ?? 'completed',
        driverMarkedCompleteAt: json['driverMarkedCompleteAt'] == null
            ? null
            : DateTime.tryParse(json['driverMarkedCompleteAt'] as String),
        circleId: json['circleId'] as String? ?? '',
        circleName: json['circleName'] as String? ?? 'Commute Circle',
        worksiteName: json['worksiteName'] as String?,
        workplaceName: json['workplaceName'] as String?,
        meetingPointLabel: json['meetingPointLabel'] as String?,
      );
}
