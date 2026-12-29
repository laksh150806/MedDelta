// Action cues and unsupported qualifiers must never be absorbed into a name.
const reserved = /\b(no|not|never|without|neither|nor|deny|denies|do|dont|cannot|must|may|might|could|then|from|pending|consider|start|stop|change|continue|all|any|hold|resume|take|takes|taking|reduce|increase|decrease|switch|replace|restart|avoid|unless|until|tomorrow|yesterday|today|tonight|instead|and|or|if|when|while|before|after|for|except|only|now|please|begin|initiate|commence|keep|maintain|remain|adjust|update|discontinue|cease|treatment|to|prn|bid|tid|qd|qod|od|tablet|tablets|capsule|capsules|paused|discontinued|stopped|withhold|with|on|off|patient|should|will)\b/i;

export function supportedName(name) {
  return /^[a-z][a-z -]{1,60}$/i.test(name) && !reserved.test(name);
}
