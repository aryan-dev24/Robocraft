// Class 6 · RoboCraft curriculum
// Based on the Class 6 plan: Robotics & Circuits, AI Literacy, Block Coding,
// with capstone projects. Lessons are written for beginners.

export const class6Data = {
  id: "class_6", name: "Class 6",
  description: "Robots, circuits, AI basics and block coding",
  gradient: "from-emerald-500/20 to-teal-600/20",
  subjects: [
    {
      id: "robotics", name: "Robotics & Circuits", icon: "Bot", color: "#34D399",
      lessons: [
        { id:"c6_r_1", title:"What is a Robot?", subject:"Robotics & Circuits", difficulty:"Beginner", readingTime:6,
          objectives:["Define a robot in simple words","Name the parts every robot needs","Spot robots in daily life"],
          theory:"A robot is a machine that can do a job on its own, or with very little help from a person. Most robots do three things again and again: they SENSE (find out what is around them), they THINK (decide what to do), and they ACT (move or make something happen).\n\nA washing machine is not usually called a robot, but a robot vacuum cleaner is. It senses walls with sensors, decides where to turn, and moves its wheels to clean the floor.\n\nRobots you may have seen:\n• A line-following toy car that stays on a black track.\n• A robotic arm in a car factory that welds parts.\n• A Mars rover that drives across rocks and takes photos.\n\nEvery robot has a body (the frame), a brain (a controller that runs the program), sensors (its eyes and ears), and actuators (the parts that move, such as motors).",
          keyConcepts:["Robot","Sense, think, act","Sensors","Actuators","Controller"] },
        { id:"c6_r_2", title:"Electric Circuits for Beginners", subject:"Robotics & Circuits", difficulty:"Beginner", readingTime:7,
          objectives:["Explain what a circuit is","Know the parts of a simple circuit","Build a closed circuit to light an LED"],
          theory:"An electric circuit is a closed path that lets electricity flow from one end of a battery to the other and back again. If the path is broken anywhere, the current stops.\n\nThe main parts of a simple circuit are:\n• A cell or battery: pushes the electricity around the circuit.\n• Wires: carry the electricity.\n• A load: uses the electricity, for example a bulb or an LED.\n• A switch: opens the path (off) or closes it (on).\n\nAn LED is a light that works only one way round. The longer leg is positive (+) and must connect to the positive side of the battery. A resistor is always used with an LED to protect it from too much current.\n\nA circuit is called a series circuit when parts follow one after another on a single path. It is a parallel circuit when each part has its own path between the same two points.",
          keyConcepts:["Closed circuit","Battery","Switch","LED","Series and parallel"] },
        { id:"c6_r_3", title:"Switches and How They Work", subject:"Robotics & Circuits", difficulty:"Beginner", readingTime:5,
          objectives:["Explain how a switch controls a circuit","Compare push, toggle and tilt switches"],
          theory:"A switch is a part that opens or closes a circuit. When it is open, the path is broken and nothing works. When it is closed, electricity can flow.\n\nCommon kinds of switch:\n• Push button: works only while you press it. Used in doorbells and game controllers.\n• Toggle switch: stays on or off after you flip it. Used in ceiling fans.\n• Tilt switch: closes when it is tilted. Robots use it to sense if they have fallen over.\n\nIn a robot, a switch can be the start button. When you press it, the controller reads the signal and starts the motors.",
          keyConcepts:["Open circuit","Closed circuit","Push button","Toggle switch","Tilt switch"] },
        { id:"c6_r_4", title:"DC Motors and Direction", subject:"Robotics & Circuits", difficulty:"Beginner", readingTime:7,
          objectives:["Describe what a DC motor does","Change the direction of a motor by swapping the wires"],
          theory:"A DC motor turns electrical energy into spinning motion. It is the motor used in most small robots. It runs on direct current (DC), which flows in one direction, usually from a battery.\n\nThe speed of a DC motor depends on the voltage: more voltage makes it spin faster. The direction depends on which wire is connected to positive and which to negative. If you swap the two wires, the motor spins the other way.\n\nIn a two-wheeled robot, each wheel has its own motor. To drive straight, both motors spin in the same direction. To turn left, the right motor spins faster than the left, or the left motor runs backwards.",
          keyConcepts:["DC motor","Voltage and speed","Direction","Two-motor steering"] },
        { id:"c6_r_5", title:"Gears: Changing Speed and Force", subject:"Robotics & Circuits", difficulty:"Beginner", readingTime:7,
          objectives:["Explain what a gear does","Tell apart a gear that speeds up from one that gives more force"],
          theory:"A gear is a wheel with teeth. When two gears mesh (their teeth fit together), turning one turns the other.\n\nGears change the speed and the force (turning power) of a motor:\n• A small gear driving a big gear makes the output slow but strong. This is useful for lifting or pulling.\n• A big gear driving a small gear makes the output fast but weaker. This is useful for speed.\n\nA gear train is a set of gears linked together. In a robot arm, a gear train lets a small motor lift a heavy arm slowly and carefully.",
          keyConcepts:["Gear","Gear teeth","Speed and force","Gear train"] },
        { id:"c6_r_6", title:"Block-Based Algorithms: Loops and Conditions", subject:"Robotics & Circuits", difficulty:"Beginner", readingTime:6,
          objectives:["Define an algorithm","Use a loop to repeat steps","Use a condition to choose between two actions"],
          theory:"An algorithm is a list of clear steps that solves a problem. A robot follows an algorithm exactly, so the steps must be precise.\n\nA loop repeats steps. For example, 'repeat 4 times: move forward 10 steps, turn right 90 degrees' draws a square.\n\nA condition makes a choice. For example, 'if the sensor sees a wall, turn left; otherwise, move forward'. Blocks in Scratch or PictoBlox show these ideas as shapes that snap together, so you can build an algorithm without typing.",
          keyConcepts:["Algorithm","Loop","Condition","Block coding"] },
      ]
    },
    {
      id: "ai", name: "AI Literacy", icon: "Brain", color: "#A78BFA",
      lessons: [
        { id:"c6_a_1", title:"What Makes a Machine Smart?", subject:"AI Literacy", difficulty:"Beginner", readingTime:6,
          objectives:["Explain what makes a machine smart","Tell a fixed machine from a machine that learns"],
          theory:"A machine seems smart when it can do a task that usually needs a human to think. A calculator is fast, but it does only what it is told. A smart machine can handle new situations.\n\nThere are two kinds of machines:\n• Fixed machines: follow exact rules written by a programmer. A timer switch that turns on a light at 6 pm is one.\n• Learning machines: learn from examples. A phone that learns to recognise your face is one.\n\nArtificial Intelligence (AI) is the name for machines that show smart behaviour. Most AI today learns from large amounts of data.",
          keyConcepts:["Artificial Intelligence","Rules","Learning from examples","Data"] },
        { id:"c6_a_2", title:"AI in Everyday Life", subject:"AI Literacy", difficulty:"Beginner", readingTime:6,
          objectives:["Name everyday examples of AI","Explain how each example uses data"],
          theory:"You use AI many times a day without noticing.\n• Voice assistants understand your spoken words and reply.\n• Maps apps pick the fastest route using traffic data.\n• Photo apps sort your pictures by face or place.\n• Video and music apps suggest what you might like next.\n• Spam filters move unwanted emails out of your inbox.\n\nIn each case, the app uses data (sounds, locations, pictures, or past choices) to make a guess. The guess is often right, but not always.",
          keyConcepts:["Voice assistant","Recommendation","Spam filter","Data-based guess"] },
        { id:"c6_a_3", title:"Digital Safety and Ethics", subject:"AI Literacy", difficulty:"Beginner", readingTime:7,
          objectives:["Describe safe habits online","Explain why fair use of AI matters"],
          theory:"Safe use of technology starts with simple habits:\n• Do not share your password, address or school name with strangers.\n• Ask a trusted adult before you download an app or click a link you do not know.\n• Think before you post a photo of someone else. Ask them first.\n\nEthics means knowing what is right and wrong. When you use AI, remember:\n• Give credit when you use someone else's work.\n• Do not use AI to cheat in a test or to copy a classmate's project.\n• Check an AI answer with a book or a teacher before you trust it. AI can be wrong.",
          keyConcepts:["Digital safety","Privacy","Ethics","Checking AI answers"] },
      ]
    },
    {
      id: "coding", name: "Block Coding", icon: "Code", color: "#4ADE80",
      lessons: [
        { id:"c6_c_1", title:"Your First Sprite in Scratch", subject:"Block Coding", difficulty:"Beginner", readingTime:6,
          objectives:["Move a sprite on the stage","Make a sprite say something"],
          theory:"In Scratch and PictoBlox, a sprite is a character that you control. The stage is the area where sprites move.\n\nTo make a sprite move, drag a 'move 10 steps' block into the code area and click it. To make a sprite speak, use the 'say Hello for 2 seconds' block.\n\nBlocks are grouped by colour: motion blocks are blue, looks blocks are purple, events blocks start a script when something happens, such as clicking the green flag.",
          keyConcepts:["Sprite","Stage","Motion block","Green flag event"] },
        { id:"c6_c_2", title:"Repeat and Decide in Blocks", subject:"Block Coding", difficulty:"Beginner", readingTime:7,
          objectives:["Use a repeat block to draw a shape","Use an if block to make a choice"],
          theory:"The 'repeat' block runs the blocks inside it a set number of times. Repeat 4 times with 'move 50 steps' and 'turn 90 degrees' inside, and the sprite draws a square.\n\nThe 'if … then' block runs its blocks only when a condition is true. For example, 'if touching the edge, then turn 15 degrees' keeps a sprite on the stage.\n\nTry this: make a sprite that moves forward and turns around when it touches the edge.",
          keyConcepts:["Repeat block","If block","Condition","Loop"] },
        { id:"c6_c_3", title:"Making a Simple Game", subject:"Block Coding", difficulty:"Beginner", readingTime:8,
          objectives:["Plan a game with a goal and a score","Use a variable to keep score"],
          theory:"A game needs a goal, rules and a way to keep score. In Scratch, a variable is a box that stores a value, such as the score.\n\nPlan first: What does the player do? What makes the score go up? When does the game end?\n\nExample plan: a cat catches falling apples. Each time the cat touches an apple, add 1 to the score variable. If the score reaches 10, show a win message and stop the game.",
          keyConcepts:["Variable","Score","Game rules","Planning"] },
      ]
    },
  ],
  projects: [
    { id:"c6_proj_1", title:"Obstacle-Avoiding Rover", subject:"Robotics & Circuits", difficulty:"Beginner", estimatedTime:"2-3 hours",
      description:"Build a small rover that drives forward and turns away when it sees an obstacle.",
      components:["Two DC motors with wheels","Chassis (plastic or cardboard)","Battery holder","Switch","Ultrasonic or IR sensor (introduced in Class 7)","Jumper wires","Breadboard"],
      steps:["Fix the two motors and wheels onto the chassis","Connect the motors to the battery through a switch","Test each motor in both directions","Add the sensor to the front of the rover","Write a program: if something is close, turn; otherwise move forward","Test the rover on a path with boxes as obstacles"] },
    { id:"c6_proj_2", title:"Automatic Street Light", subject:"Robotics & Circuits", difficulty:"Beginner", estimatedTime:"2 hours",
      description:"Make a street light that turns on automatically when it gets dark, using a light-sensing resistor (LDR).",
      components:["LED","LDR (light-dependent resistor)","Resistor (about 220 ohm, for the LED)","Resistor (about 10k ohm, with the LDR)","Breadboard and jumper wires","Battery pack"],
      steps:["Place the LED and its resistor on the breadboard","Build the LDR circuit as a voltage divider","Connect the LDR's middle point to a sensor input","Cover the LDR and check that the LED turns on","Uncover the LDR and check that the LED turns off","Explain to a friend how the light knows when it is dark"] },
    { id:"c6_proj_3", title:"Voice or Image Sprite Game", subject:"Block Coding", difficulty:"Beginner", estimatedTime:"3 hours",
      description:"Create a Scratch or PictoBlox game where a sprite reacts to a voice command or to a picture the camera sees.",
      components:["A computer with Scratch or PictoBlox","A microphone or webcam (optional)"],
      steps:["Choose a theme for the game and draw or pick two sprites","Add a start event and a score variable","Make the player's sprite move with the arrow keys","Add a voice or camera command to trigger the action","Add a win and a lose condition","Test the game with a classmate and fix one problem they find"] },
  ],
  quizzes: {
    "c6_r_1": [
      { q:"What are the three main things most robots do?", type:"mcq", options:["Sleep, eat, grow","Sense, think, act","Read, write, draw","Heat, cool, store"], answer:1, explanation:"Robots sense their surroundings, think about what to do, and act." },
      { q:"Which part of a robot moves it?", type:"mcq", options:["Sensor","Actuator","Controller","Frame"], answer:1, explanation:"Actuators, such as motors, make the robot move." },
    ],
    "c6_r_2": [
      { q:"A circuit must be ___ for electricity to flow.", type:"fill", answer:"closed", explanation:"A broken path stops the current, so the circuit must be closed." },
      { q:"The longer leg of an LED is the ___ leg.", type:"mcq", options:["Negative","Positive","Neutral","Earth"], answer:1, explanation:"The longer leg is positive and connects to the battery's positive side." },
    ],
    "c6_a_1": [
      { q:"Which machine learns from examples?", type:"mcq", options:["A fixed timer","A calculator","A phone that recognises your face","A torch"], answer:2, explanation:"Learning machines improve from examples; a fixed timer only follows rules." },
      { q:"Artificial Intelligence means machines that show ___ behaviour.", type:"fill", answer:"smart", explanation:"AI is the name for machines that show smart behaviour." },
    ],
    "c6_c_1": [
      { q:"Which block starts a script when you click the flag?", type:"mcq", options:["Green flag event","Move block","Say block","Repeat block"], answer:0, explanation:"The green flag event starts the script when clicked." },
    ],
    "c6_c_2": [
      { q:"A repeat block with 4 turns of 90 degrees draws a ___.", type:"fill", answer:"square", explanation:"Four 90-degree turns complete a square." },
    ],
  },
};
