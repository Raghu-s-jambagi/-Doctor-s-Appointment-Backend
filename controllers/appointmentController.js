const Appointment = require("../models/appointmentModel");
const Notification = require("../models/notificationModel");
const User = require("../models/userModel");

// Get all appointments, optionally filtered by userId or doctorId
const getallappointments = async (req, res) => {
  try {
    const keyword = req.query.search
      ? {
          $or: [
            { userId: req.query.search },
            { doctorId: req.query.search }
          ],
        }
      : {};

    const appointments = await Appointment.find(keyword)
      .populate("doctorId")
      .populate("userId");

    return res.send(appointments);
  } catch (error) {
    console.error("Error getting appointments:", error);
    return res.status(500).send("Unable to get appointments");
  }
};

// Book an appointment ensuring no time conflicts
const bookappointment = async (req, res) => {
  try {
    const { date, time, age, bloodGroup, gender, number, familyDiseases, doctorId, doctorname } = req.body;
    const userId = req.locals; // ensure this holds the logged-in user's ID

    // Check if the same doctor has an appointment at the same date and time
    const alreadyFound = await Appointment.find({
      doctorId: doctorId,
      //date: date,
      time: time,
    });

    if (alreadyFound.length > 0) {
      return res.status(400).send("This time slot is already booked. Please choose another time.");
    }

    // Create appointment instance
    const appointment = new Appointment({
      date,
      time,
      age,
      bloodGroup,
      gender,
      number,
      familyDiseases,
      doctorId,
      userId,
    });

    // Save appointment
    const result = await appointment.save();

    // Create notification for the user
    const usernotification = new Notification({
      userId: userId,
      content: `You booked an appointment with Dr. ${doctorname} for ${date} at ${time}.`,
    });
    await usernotification.save();

    // Fetch user details
    const user = await User.findById(userId);

    // Create notification for the doctor
    const doctornotification = new Notification({
      userId: doctorId,
      content: `You have an appointment with ${user.firstname} ${user.lastname} on ${date} at ${time}. Age: ${user.age}, Blood Group: ${user.bloodGroup}, Gender: ${user.gender}, Mobile: ${user.number}, Family Diseases: ${user.familyDiseases}.`,
    });
    await doctornotification.save();

    return res.status(201).send(result);

  } catch (error) {
    console.error("Error booking appointment:", error);
    return res.status(500).send("Unable to book appointment");
  }
};

// Mark appointment as completed and notify user and doctor
const completed = async (req, res) => {
  try {
    const { appointid, doctorId, doctorname } = req.body;
    const userId = req.locals; // ensure this holds the logged-in user's ID

    // Update appointment status
    await Appointment.findOneAndUpdate(
      { _id: appointid },
      { status: "Completed" }
    );

    // Notify the user
    const usernotification = new Notification({
      userId: userId,
      content: `Your appointment with Dr. ${doctorname} has been completed.`,
    });
    await usernotification.save();

    // Fetch user details
    const user = await User.findById(userId);

    // Notify the doctor
    const doctornotification = new Notification({
      userId: doctorId,
      content: `Your appointment with ${user.firstname} ${user.lastname} has been completed.`,
    });
    await doctornotification.save();

    return res.status(201).send("Appointment completed");

  } catch (error) {
    console.error("Error completing appointment:", error);
    return res.status(500).send("Unable to complete appointment");
  }
};

module.exports = {
  getallappointments,
  bookappointment,
  completed,
};
