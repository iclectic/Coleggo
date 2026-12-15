class LocationSharePin {
  const LocationSharePin({
    required this.profileId,
    required this.firstName,
    required this.initials,
    required this.approxLatitude,
    required this.approxLongitude,
    required this.sharedAt,
    required this.isMe,
    this.stale = false,
  });

  final String profileId;
  final String firstName;
  final String initials;
  final double approxLatitude;
  final double approxLongitude;
  final DateTime? sharedAt;
  final bool isMe;
  final bool stale;

  factory LocationSharePin.fromJson(Map<String, dynamic> json) {
    final sharedRaw = json['sharedAt'];
    return LocationSharePin(
      profileId: json['profileId'] as String? ?? '',
      firstName: json['firstName'] as String? ?? '',
      initials: json['initials'] as String? ?? '',
      approxLatitude: (json['approxLatitude'] as num?)?.toDouble() ?? 0,
      approxLongitude: (json['approxLongitude'] as num?)?.toDouble() ?? 0,
      sharedAt: sharedRaw is String ? DateTime.tryParse(sharedRaw) : null,
      isMe: json['isMe'] as bool? ?? false,
      stale: json['stale'] as bool? ?? false,
    );
  }
}

class JourneyLocationShares {
  const JourneyLocationShares({
    required this.sharingByMe,
    required this.pins,
    this.note,
  });

  final bool sharingByMe;
  final List<LocationSharePin> pins;
  final String? note;

  factory JourneyLocationShares.fromJson(Map<String, dynamic> json) {
    return JourneyLocationShares(
      sharingByMe: json['sharingByMe'] as bool? ?? false,
      note: json['note'] as String?,
      pins: (json['pins'] as List<dynamic>? ?? const [])
          .whereType<Map<String, dynamic>>()
          .map(LocationSharePin.fromJson)
          .where((pin) => pin.profileId.isNotEmpty)
          .toList(),
    );
  }
}
