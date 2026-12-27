# Mission execution

Record: `Mission` with steps and dependencies. Screen: Automation > Mission control. `services.missions.start` is pending execution workers.
Missions are never simulated with browser timers. Durable execution, reconnecting to a running mission and live step events are backend work.
