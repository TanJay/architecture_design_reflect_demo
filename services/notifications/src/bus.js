// Event bus. Stand-in for a NATS client: Parcelry has no npm dependencies,
// so messages are delivered inside this process only, but the server address
// is still read from the environment exactly as a real client would read it.
const { EventEmitter } = require("node:events");

const NATS_URL = process.env.NATS_URL || "nats://localhost:4222";
console.log(`[notifications] using event bus ${NATS_URL}`);

const emitter = new EventEmitter();

// Send an event to every handler registered for the topic.
// Delivery is asynchronous, like a real broker: the caller never waits.
function publish(topic, payload) {
  const message = JSON.parse(JSON.stringify(payload));
  setImmediate(() => emitter.emit(topic, message));
}

// Register a handler for a topic. A failing handler is logged and does
// not take the service down or block other handlers.
function subscribe(topic, handler) {
  emitter.on(topic, async (message) => {
    try {
      await handler(message);
    } catch (err) {
      console.error(`[notifications] handler for ${topic} failed: ${err.message}`);
    }
  });
}

module.exports = { publish, subscribe };
