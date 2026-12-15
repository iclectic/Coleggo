import 'package:flutter/widgets.dart';

/// Shared navigator observer so screens can pause work when covered.
final RouteObserver<ModalRoute<void>> coleggoRouteObserver =
    RouteObserver<ModalRoute<void>>();
