import 'package:flutter/material.dart';

import 'map_motion.dart';

/// Soft indigo pulse behind a newly bound Circle meeting-point pin.
class PulsingMeetingPin extends StatefulWidget {
  const PulsingMeetingPin({
    super.key,
    required this.pulsing,
    this.reduceMotion = false,
    this.tooltip = 'Circle meeting point',
    this.onTap,
    this.icon = Icons.hail,
    this.color = Colors.indigo,
    this.size = 36,
  });

  final bool pulsing;
  /// When true, keep a static highlight instead of animating.
  final bool reduceMotion;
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

  bool _shouldAnimate(BuildContext context) {
    if (!widget.pulsing) return false;
    return !prefersReducedMapMotion(
      context,
      userPrefersReduced: widget.reduceMotion,
    );
  }

  void _syncController(BuildContext context) {
    final animate = _shouldAnimate(context);
    if (animate && !_controller.isAnimating) {
      _controller.repeat(reverse: true);
    } else if (!animate && _controller.isAnimating) {
      _controller
        ..stop()
        ..value = 0;
    }
  }

  @override
  void initState() {
    super.initState();
    _controller = AnimationController(
      vsync: this,
      duration: const Duration(milliseconds: 1100),
    );
  }

  @override
  void didChangeDependencies() {
    super.didChangeDependencies();
    _syncController(context);
  }

  @override
  void didUpdateWidget(covariant PulsingMeetingPin oldWidget) {
    super.didUpdateWidget(oldWidget);
    _syncController(context);
  }

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  @override
  Widget build(BuildContext context) {
    final animate = _shouldAnimate(context);
    final showHalo = widget.pulsing;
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
              final t = animate ? _controller.value : 0.0;
              final scale = animate ? 1 + (t * 0.45) : 1.15;
              final opacity = animate ? 0.35 + ((1 - t) * 0.35) : 0.45;
              return Stack(
                alignment: Alignment.center,
                children: [
                  if (showHalo)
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
