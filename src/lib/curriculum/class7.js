// Class 7 · RoboCraft curriculum
// Based on the Class 7 plan: Sensors & Actuators, AI & Data, lab work with
// IR and ultrasonic sensors and block coding, with capstone projects.

export const class7Data = {
  id: "class_7", name: "Class 7",
  description: "Sensors, actuators, data for AI and smarter programs",
  gradient: "from-sky-500/20 to-indigo-600/20",
  subjects: [
    {
      id: "robotics", name: "Sensors & Actuators", icon: "Bot", color: "#38BDF8",
      lessons: [
        { id:"c7_r_1", title:"Analog and Digital Signals", subject:"Sensors & Actuators", difficulty:"Beginner", readingTime:7,
          objectives:["Tell an analog signal from a digital signal","Give examples of each"],
          theory:"A signal is information carried by a changing electrical value. There are two main kinds:\n• Digital signal: has only two levels, ON (1) or OFF (0). A light switch sends a digital signal.\n• Analog signal: can take any value in a range. A dimmer knob that sets brightness anywhere between dark and bright sends an analog signal.\n\nMicrocontrollers such as the Arduino can read digital pins (HIGH or LOW) and analog pins (values from 0 to 1023 on an Arduino Uno). Many sensors give analog values, so the controller reads them and turns them into useful numbers.",
          keyConcepts:["Signal","Digital","Analog","HIGH and LOW","Analog-to-digital reading"] },
        { id:"c7_r_2", title:"IR Sensors: Seeing Black and White", subject:"Sensors & Actuators", difficulty:"Beginner", readingTime:7,
          objectives:["Explain how an IR sensor works","Use an IR sensor to detect a dark line"],
          theory:"An IR (infrared) sensor has two parts: an IR LED that sends invisible infrared light, and an IR receiver that measures how much light comes back.\n\nA dark surface such as black tape absorbs most of the light, so the receiver reads a low value. A light surface reflects the light, so the receiver reads a high value. This is how a line-following robot tells the black line from the white floor.\n\nIR sensors work best at short distances, about a few centimetres. Bright sunlight can confuse them.",
          keyConcepts:["Infrared","Reflection","Absorption","Line sensing"] },
        { id:"c7_r_3", title:"Ultrasonic Sensors: Measuring Distance", subject:"Sensors & Actuators", difficulty:"Intermediate", readingTime:8,
          objectives:["Explain how an ultrasonic sensor measures distance","Calculate distance from the time of an echo"],
          theory:"An ultrasonic sensor, such as the HC-SR04, sends a short burst of high-pitched sound (too high for humans to hear) and listens for the echo.\n\nThe controller measures how long the echo takes to come back. Sound travels about 343 metres per second in air, so:\n distance = (time × 0.0343) ÷ 2 centimetres, where time is in microseconds.\n\nThe division by 2 is needed because the sound travels to the object and back.",
          keyConcepts:["Ultrasonic","Echo","Speed of sound","Distance formula"] },
        { id:"c7_r_4", title:"Temperature and Humidity Sensors", subject:"Sensors & Actuators", difficulty:"Beginner", readingTime:6,
          objectives:["Describe what temperature and humidity sensors measure","Give a use for each sensor"],
          theory:"A temperature sensor measures how hot or cold something is. A humidity sensor measures how much water vapour is in the air.\n\nA weather station uses both sensors together. A greenhouse uses them to keep plants in a healthy range. Many sensor modules put both sensors in one small board, so one wire-set gives two readings.",
          keyConcepts:["Temperature sensor","Humidity","Weather station","Sensor module"] },
        { id:"c7_r_5", title:"Servo Motors: Turning to an Angle", subject:"Sensors & Actuators", difficulty:"Intermediate", readingTime:7,
          objectives:["Explain how a servo motor differs from a DC motor","Set a servo to a given angle"],
          theory:"A servo motor turns to a set angle, usually between 0 and 180 degrees, and holds that position. A DC motor spins continuously and does not know its angle.\n\nA servo is controlled by a signal called PWM (pulse width modulation). The width of each pulse sets the angle. Servos are used in robot arms, steering systems, and smart dustbin lids.",
          keyConcepts:["Servo","Angle","PWM","Holding position"] },
      ]
    },
    {
      id: "ai", name: "AI & Data", icon: "Brain", color: "#A78BFA",
      lessons: [
        { id:"c7_a_1", title:"Pattern Recognition", subject:"AI & Data", difficulty:"Beginner", readingTime:6,
          objectives:["Explain what a pattern is","Find patterns in a set of data"],
          theory:"A pattern is something that repeats in a predictable way. People notice patterns all the time: the bus comes every 10 minutes, or a cricket ball swings in a certain way.\n\nAI systems find patterns in large sets of examples. If a program sees 1,000 pictures of cats and dogs, it can notice that cats often have pointed ears and dogs often have longer noses. This is pattern recognition.",
          keyConcepts:["Pattern","Pattern recognition","Examples"] },
        { id:"c7_a_2", title:"Training a Simple Classifier", subject:"AI & Data", difficulty:"Intermediate", readingTime:8,
          objectives:["Describe the steps to train a classifier","Explain labels and test data"],
          theory:"A classifier sorts things into groups. To build one, you need three steps:\n1. Collect examples and give each one a label (for example, 'ripe banana' or 'unripe banana').\n2. Train: the program studies the labelled examples and learns the differences.\n3. Test: show new examples it has never seen and check how many it sorts correctly.\n\nTools such as Teachable Machine let you train an image or sound classifier in a web browser, without writing code.",
          keyConcepts:["Classifier","Labels","Training data","Test data","Accuracy"] },
        { id:"c7_a_3", title:"Bias in Data", subject:"AI & Data", difficulty:"Beginner", readingTime:7,
          objectives:["Define bias in data","Explain how unfair data gives unfair results"],
          theory:"Bias happens when the examples used to train an AI are not fair or complete. For example, if a face-recognition system is trained only on photos of people from one group, it may fail to recognise people from other groups.\n\nTo reduce bias, use examples that cover many kinds of people, places and situations, and test the system on each group. A good AI is only as fair as the data it learns from.",
          keyConcepts:["Bias","Fair data","Representative examples","Testing for fairness"] },
      ]
    },
    {
      id: "coding", name: "Block Coding and Variables", icon: "Code", color: "#4ADE80",
      lessons: [
        { id:"c7_c_1", title:"Variables and Nested Loops", subject:"Block Coding and Variables", difficulty:"Intermediate", readingTime:8,
          objectives:["Create and change a variable","Put one loop inside another"],
          theory:"A variable stores a value that can change while the program runs. 'Set speed to 50' stores 50; 'change speed by 10' adds 10 to it.\n\nA nested loop is a loop inside another loop. The inner loop runs fully each time the outer loop runs once. For example, repeat 3 times (repeat 4 times: move 10 steps, turn 90 degrees) draws a square three times, once for each outer step.",
          keyConcepts:["Variable","Set and change","Nested loop","Inner and outer loop"] },
        { id:"c7_c_2", title:"Drawing Patterns with Loops", subject:"Block Coding and Variables", difficulty:"Intermediate", readingTime:7,
          objectives:["Draw a repeated pattern with nested loops","Change a variable inside a loop to grow a shape"],
          theory:"Nested loops can draw patterns. Repeat 36 times: turn 10 degrees, then repeat 4 times: move 50 steps, turn 90 degrees. This draws a flower of squares.\n\nIf you change a variable inside the loop, the pattern grows. For example, add 5 to the step length each time to draw a spiral.",
          keyConcepts:["Pattern","Spiral","Variable in a loop"] },
      ]
    },
  ],
  projects: [
    { id:"c7_proj_1", title:"Line-Following Robot", subject:"Sensors & Actuators", difficulty:"Intermediate", estimatedTime:"3-4 hours",
      description:"Build a robot that follows a black line on white paper using two IR sensors.",
      components:["Arduino Uno (or similar controller)","Two IR sensors","Two DC motors and wheels","Motor driver (L298N)","Chassis","Battery pack","Jumper wires","Black electrical tape"],
      steps:["Assemble the chassis with the motors and wheels","Connect the motor driver to the controller","Mount the two IR sensors at the front, pointing at the floor","Read both sensors and print the values to check them","Write the rule: if the left sensor sees the line, turn left; if the right sees it, turn right; otherwise go straight","Test on a track made with black tape and adjust the threshold"] },
    { id:"c7_proj_2", title:"Smart Dustbin", subject:"Sensors & Actuators", difficulty:"Intermediate", estimatedTime:"3 hours",
      description:"A dustbin whose lid opens by itself when someone comes close, using an ultrasonic sensor and a servo motor.",
      components:["Arduino Uno (or similar controller)","Ultrasonic sensor (HC-SR04)","Servo motor","Small bin or box","Battery pack","Jumper wires"],
      steps:["Attach the servo to the lid of the bin","Mount the ultrasonic sensor on the front of the bin","Read the distance from the sensor","If the distance is less than 20 cm, turn the servo to 90 degrees to open the lid","Wait 3 seconds, then close the lid again","Test with your hand moving toward and away from the bin"] },
    { id:"c7_proj_3", title:"Plant Watering Alert", subject:"Sensors & Actuators", difficulty:"Intermediate", estimatedTime:"2-3 hours",
      description:"A system that warns you when the soil is dry, using a soil moisture sensor and a buzzer or LED.",
      components:["Arduino Uno (or similar controller)","Soil moisture sensor","LED and buzzer","Resistor for the LED","Breadboard and jumper wires","Potted plant"],
      steps:["Insert the soil moisture sensor into the pot","Connect the sensor to an analog pin","Read the moisture value and print it","Find the value for dry soil and for wet soil","When the soil is dry, turn on the LED and buzzer","Test by drying and watering the soil"] },
  ],
  quizzes: {
    "c7_r_1": [
      { q:"Which signal has only two levels?", type:"mcq", options:["Analog","Digital","Infinite","Random"], answer:1, explanation:"A digital signal is either ON (1) or OFF (0)." },
    ],
    "c7_r_2": [
      { q:"A black line looks ___ to an IR sensor.", type:"mcq", options:["Brighter","Darker, because it absorbs light","Louder","Hotter"], answer:1, explanation:"Black surfaces absorb IR light, so the receiver reads a low value." },
    ],
    "c7_r_3": [
      { q:"Why is the echo time divided by 2 in the distance formula?", type:"mcq", options:["Sound slows down","The sound travels to the object and back","The sensor has two parts","It is a random choice"], answer:1, explanation:"The echo travels a round trip, so the distance is half the total path." },
    ],
    "c7_r_5": [
      { q:"A servo motor is best described as one that:", type:"mcq", options:["Spins forever","Turns to a set angle and holds it","Only works in the dark","Makes sound"], answer:1, explanation:"Servos move to a set angle, usually 0 to 180 degrees, and hold the position." },
    ],
    "c7_a_1": [
      { q:"Finding things that repeat in data is called ___ recognition.", type:"fill", answer:"pattern", explanation:"Pattern recognition finds repeated, predictable structure in data." },
    ],
    "c7_a_2": [
      { q:"In a classifier, what does 'label' mean?", type:"mcq", options:["The name of the program","The category given to each example","The size of the screen","The speed of the computer"], answer:1, explanation:"A label tells the classifier which group an example belongs to." },
    ],
    "c7_a_3": [
      { q:"Bias in AI usually comes from:", type:"mcq", options:["Fast computers","Unfair or incomplete training data","Too many colours","Long names"], answer:1, explanation:"If the training examples are unfair or incomplete, the AI learns unfair results." },
    ],
    "c7_c_1": [
      { q:"A loop inside another loop is called a ___ loop.", type:"fill", answer:"nested", explanation:"A nested loop is a loop placed inside another loop." },
    ],
  },
};
