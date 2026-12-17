# SmartGrade Web (smartDood)

Personal multi-device client for SmartGrade / Dealor IoT water heaters.

## Job

Turn the house water heater on/off in one tap, manage schedules including **true delete** (not only disable), from phone/desktop/tablet using the same cloud API as the official Android app.

## Audience

Home owners who already have SmartGrade accounts and boiler switches (product types 6/8).

## Constraints

- Same backend: `https://api.iotechv.com/` + MQTT `tcp://vernemq.iotechv.com:1883`
- Phone OTP login (official flow)
- Hebrew-first, RTL-friendly
- Must expose delete schedule as a primary action
