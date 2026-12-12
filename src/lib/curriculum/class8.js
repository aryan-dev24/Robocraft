// Class 8 · RoboCraft curriculum
// Based on the Class 8 plan: Microcontrollers & Embedded Systems, the move from
// blocks to Python, and Arduino and Python lab work, with capstone projects.

export const class8Data = {
  id: "class_8", name: "Class 8",
  description: "Microcontrollers, motor drivers, wireless control and Python basics",
  gradient: "from-amber-500/20 to-orange-600/20",
  subjects: [
    {
      id: "robotics", name: "Microcontrollers & Embedded Systems", icon: "Cpu", color: "#F59E0B",
      lessons: [
        { id:"c8_r_1", title:"Architecture of a Microcontroller Board", subject:"Microcontrollers & Embedded Systems", difficulty:"Intermediate", readingTime:8,
          objectives:["Name the main parts of a microcontroller board","Explain what an embedded system is"],
          theory:"A microcontroller is a small computer on one chip. It has a processor (the part that runs the program), memory (to store the program and data), and input and output pins that connect to sensors and motors.\n\nBoards such as the Arduino Uno and the Quarky board are built around microcontrollers. An embedded system is a computer built into a device to control one job, such as a washing machine, a car's engine control, or a robot's motor driver.\n\nThe program is written on a computer, then uploaded to the board, where it runs again and again.",
          keyConcepts:["Microcontroller","Processor","Memory","Input and output pins","Embedded system"] },
        { id:"c8_r_2", title:"PWM: Controlling Speed with Pulses", subject:"Microcontrollers & Embedded Systems", difficulty:"Intermediate", readingTime:7,
          objectives:["Explain what PWM is","Relate the duty cycle to motor speed"],
          theory:"PWM (pulse width modulation) makes a digital pin act like a dimmer. The pin switches ON and OFF very quickly. The duty cycle is the share of time the pin is ON.\n• 0 percent duty cycle: the motor is off.\n• 50 percent duty cycle: the motor runs at about half speed.\n• 100 percent duty cycle: full speed.\n\nOn an Arduino Uno, PWM is available on pins marked with a tilde (~). The value written to the pin ranges from 0 to 255.",
          keyConcepts:["PWM","Duty cycle","Speed control","Value range 0 to 255"] },
        { id:"c8_r_3", title:"Motor Drivers and the L298N", subject:"Microcontrollers & Embedded Systems", difficulty:"Intermediate", readingTime:8,
          objectives:["Explain why a motor driver is needed","Describe how the L298N drives two motors"],
          theory:"A microcontroller pin gives only a small current, not enough to run a motor. A motor driver takes a small control signal from the controller and switches a larger current from the battery to the motor.\n\nThe L298N is a common motor driver that can run two DC motors. It has direction pins for each motor and an enable pin that accepts PWM for speed. Connecting the controller's ground to the driver's ground is essential.",
          keyConcepts:["Motor driver","Current","L298N","Direction pins","Enable pin"] },
        { id:"c8_r_4", title:"Wireless Communication: Bluetooth and Wi-Fi", subject:"Microcontrollers & Embedded Systems", difficulty:"Intermediate", readingTime:8,
          objectives:["Compare Bluetooth and Wi-Fi for robots","Explain how a phone can send commands to a robot"],
          theory:"Wireless communication lets a robot receive commands without wires.\n• Bluetooth: short range (about 10 metres), low power, and easy to pair with a phone. Good for a remote-controlled car.\n• Wi-Fi: longer range and faster, but uses more power. Good for a robot that streams video.\n\nA Bluetooth module, such as the HC-05, sends whatever a phone app types. The controller reads each character and moves the motors, for example 'F' for forward and 'S' for stop.",
          keyConcepts:["Bluetooth","Wi-Fi","Range","Commands","Module"] },
        { id:"c8_r_5", title:"Reading Sensor Thresholds", subject:"Microcontrollers & Embedded Systems", difficulty:"Intermediate", readingTime:7,
          objectives:["Define a threshold","Use a threshold to make a decision"],
          theory:"A threshold is a value that marks the point where a decision changes. For a line-following robot, the threshold might be 500: readings below 500 mean white floor, readings above mean black line.\n\nChoosing a good threshold takes testing. Read the sensor on the floor and on the line, then pick a value between the two. Sunlight or a dirty floor can change the readings, so check the threshold again in each new place.",
          keyConcepts:["Threshold","Calibration","Decision","Testing"] },
      ]
    },
    {
      id: "python", name: "Python Basics", icon: "Code", color: "#4ADE80",
      lessons: [
        { id:"c8_p_1", title:"From Blocks to Python Text", subject:"Python Basics", difficulty:"Beginner", readingTime:6,
          objectives:["Explain why text code follows the same ideas as blocks","Write a first Python print statement"],
          theory:"Block coding and Python teach the same ideas: variables, loops and conditions. The difference is that Python is written as text. A block that says 'say Hello' becomes print('Hello') in Python.\n\nPython is case-sensitive and uses indentation (spaces at the start of a line) to show which lines belong to a loop or condition. Indentation must be consistent.",
          keyConcepts:["Print","Text code","Indentation","Case sensitive"] },
        { id:"c8_p_2", title:"Variables and Simple Arithmetic", subject:"Python Basics", difficulty:"Beginner", readingTime:7,
          objectives:["Create variables in Python","Use arithmetic operators"],
          theory:"A variable stores a value. In Python you create one by writing a name, an equals sign and a value, for example speed = 50.\n\nThe arithmetic operators are + (add), - (subtract), * (multiply), / (divide), and ** (power). Python follows the usual order of operations, so 2 + 3 * 4 is 14.",
          keyConcepts:["Variable","Assignment","Operators","Order of operations"] },
        { id:"c8_p_3", title:"Conditions and Loops in Python", subject:"Python Basics", difficulty:"Intermediate", readingTime:8,
          objectives:["Write an if and else statement","Write a for loop and a while loop"],
          theory:"An if statement runs code only when a condition is true:\n if distance < 20:\n     print('Object close')\nelse:\n     print('Path clear')\n\nA for loop repeats code for each item in a list or range. for i in range(4) runs four times. A while loop repeats as long as a condition stays true.",
          keyConcepts:["If","Else","For loop","While loop","Range"] },
        { id:"c8_p_4", title:"Lists and Functions", subject:"Python Basics", difficulty:"Intermediate", readingTime:8,
          objectives:["Store several values in a list","Write and call a function"],
          theory:"A list holds several values in order, for example readings = [12, 40, 25]. You can read one item with readings[0] (the first item is at position 0).\n\nA function is a named block of code you can call many times. def turn_left(): followed by indented steps defines it, and turn_left() runs it. Functions make a robot program shorter and easier to read.",
          keyConcepts:["List","Index","Function","Def","Call"] },
      ]
    },
  ],
  projects: [
    { id:"c8_proj_1", title:"Bluetooth-Controlled Robotic Car", subject:"Microcontrollers & Embedded Systems", difficulty:"Intermediate", estimatedTime:"4-5 hours",
      description:"A car controlled from a phone over Bluetooth, with forward, backward, left and right commands.",
      components:["Arduino Uno (or similar controller)","Bluetooth module (HC-05)","L298N motor driver","Two DC motors and wheels","Chassis","Battery pack","Jumper wires","Phone with a Bluetooth controller app"],
      steps:["Build the chassis and connect the motors to the L298N","Connect the Bluetooth module to the controller's serial pins","Pair the phone with the Bluetooth module","Write code that reads one letter at a time: F, B, L, R, S","Map each letter to the motor directions","Test each command, then add speed control with PWM"] },
    { id:"c8_proj_2", title:"Smart Home Security and Fire Alarm", subject:"Microcontrollers & Embedded Systems", difficulty:"Intermediate", estimatedTime:"4 hours",
      description:"A system that sounds a buzzer and turns on a light when a door opens or heat is detected.",
      components:["Arduino Uno (or similar controller)","Reed switch or tilt switch (door sensor)","Temperature sensor","Buzzer","LED","Resistors","Breadboard and jumper wires"],
      steps:["Mount the door sensor so it opens and closes with the door","Read the door sensor as a digital input","Read the temperature sensor and set a threshold for a fire alarm","When the door opens or the temperature is above the threshold, sound the buzzer and light the LED","Test each sensor separately, then together","Write a short note on how to make the system safer"] },
    { id:"c8_proj_3", title:"Gesture-Recognition Attendance Prototype", subject:"Python Basics", difficulty:"Advanced", estimatedTime:"5 hours",
      description:"A prototype that records attendance when a student shows a gesture, written in Python with a simple rule-based check.",
      components:["Computer with Python installed","Webcam or simple buttons as a stand-in for gestures","Notebook or a text file for records"],
      steps:["Decide on two gestures, for example a raised hand and a thumbs up","Write a Python function that takes a gesture name as input","Use an if statement to record present or absent","Store each record in a list and save it to a text file","Test with several classmates","Note what the prototype cannot yet do, such as recognising faces, and why"] },
  ],
  quizzes: {
    "c8_r_1": [
      { q:"What is an embedded system?", type:"mcq", options:["A computer built into a device to control one job","A type of internet cable","A video game","A battery brand"], answer:0, explanation:"An embedded system is a computer inside a device that controls a specific task." },
    ],
    "c8_r_2": [
      { q:"A PWM duty cycle of 50 percent means the motor runs at about:", type:"mcq", options:["Full speed","Half speed","No speed","Reverse speed"], answer:1, explanation:"The pin is ON half the time, so the motor runs at about half speed." },
    ],
    "c8_r_3": [
      { q:"Why is a motor driver needed?", type:"mcq", options:["To store programs","To switch a larger current for the motor","To show the time","To connect to Wi-Fi"], answer:1, explanation:"A controller pin cannot supply enough current, so a driver switches the battery's current." },
    ],
    "c8_r_4": [
      { q:"Which wireless option is better for a short-range remote-controlled car?", type:"mcq", options:["Bluetooth","Wi-Fi","Infrared only","Radio from space"], answer:0, explanation:"Bluetooth is low power and easy to pair with a phone for short-range control." },
    ],
    "c8_p_1": [
      { q:"Which Python line prints Hello?", type:"mcq", options:["say('Hello')","print('Hello')","echo Hello","show Hello"], answer:1, explanation:"In Python, print() displays text on the screen." },
    ],
    "c8_p_2": [
      { q:"What is the value of 2 + 3 * 4 in Python?", type:"mcq", options:["20","14","11","24"], answer:1, explanation:"Multiplication comes first, so 3 * 4 = 12, then 2 + 12 = 14." },
    ],
    "c8_p_4": [
      { q:"What is the position of the first item in a Python list?", type:"mcq", options:["1","0","-1","First"], answer:1, explanation:"Python counts list positions from 0." },
    ],
  },
};
