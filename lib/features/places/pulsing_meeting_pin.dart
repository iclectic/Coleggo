import 'package:flutter/material.dart';

/// Soft indigo pulse behind a newly bound Circle meeting-point pin.
class PulsingMeetingPin extends StatefulWidget {
  const PulsingMeetingPin({
    super.key,
    required this.pulsing,
    this.tooltip = 'Circle meeting point',
    this.onTap,
    this.icon = Icons.hail,
    this.color = Colors.indigo,
    this.size = 36,
  });

  final bool pulsing;
  final String tooltip;
  final VoidCallback? onTap;
  final IconData icon;
  final Color color;
  final double size;

  @override
  State<PulsingMeetingPin> createState() => _PulsingMeetingPinState();
}

class _PulsingMeetingPinState extends State<PulsingMeetingPin>
    with SingleTickerProviderStateMixin {
  late final AnimationController _controller;

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1100),
    );
    if (widget.pulsing) {
      _controller.repeat(reverse: true);
    }
  }

  @override
  void didUpdateWidget(covariant PulsingMeetingPin oldWidget) {
    super.didUpdateWidget(oldWidget);
    if (widget.pulsing && !_controller.isAnimating) {
      _controller.repeat(reverse: true);
    } else if (!widget.pulsing && _controller.isAnimating) {
      _controller
        ..stop()
        ..value = 0;
    }
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    return Tooltip(
      message: widget.tooltip,
      child: GestureDetector(
        onTap: widget.onTap,
        child: SizedBox(
          width: 56,
          height: 56,
          child: AnimatedBuilder(
            animation: _controller,
            builder: (context, child) {
              final t = widget.pulsing ? _controller.value : 0.0;
              final scale = 1 + (t * 0.45);
              final opacity = 0.35 + ((1 - t) * 0.35);
              return Stack(
                alignment: Alignment.center,
                children: [
                  if (widget.pulsing)
                    Transform.scale(
                      scale: scale,
                      child: Container(
                        width: 28,
                        height: 28,
                        decoration: BoxDecoration(
                          shape: BoxShape.circle,
                          color: widget.color.withValues(alpha: opacity),
                        ),
                      ),
                    ),
                  child!,
                ],
              );
            },
            child: Icon(widget.icon, color: widget.color, size: widget.size),
          ),
        ),
      ),
    );
  }
}
