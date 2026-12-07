
const mongoose = require("mongoose");
const request = require("supertest");
const os = require("os");

process.env.JWT_SECRET = "test-secret-key-for-jest";
process.env.NODE_ENV = "test";

jest.mock("../src/socket", () => ({
  getIO: () => ({
    to: () => ({
      emit: jest.fn(),
    }),
  }),
}));

const app = require("../src/app");
const User = require("../src/models/User");

let authAgent;

const testUser = {
  name: "Test User",
  email: "testuser@example.com",
  password: "TestPassword123",
};

beforeAll(async () => {
  await mongoose.connect(
    "mongodb://127.0.0.1:27017/pulseworks_jest_test",
    {
      serverSelectionTimeoutMS: 5000,
      runtimeAdapters: {
        os,
      },
    }
  );

  await mongoose.connection.dropDatabase();

  await User.create(testUser);

  authAgent = request.agent(app);

  await authAgent.post("/api/auth/login").send({
    email: testUser.email,
    password: testUser.password,
  });
}, 20000);

afterAll(async () => {
  if (mongoose.connection.readyState === 1) {
    await mongoose.connection.dropDatabase();
    await mongoose.disconnect();
  }
});

describe("Authentication API", () => {
  test("should register a new user", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send({
        name: "New User",
        email: "newuser@example.com",
        password: "Password123",
      });

    expect(response.status).toBe(201);
    expect(response.body.success).toBe(true);
    expect(response.body.user.email).toBe("newuser@example.com");
    expect(response.body.user.role).toBe("member");
  });

  test("should reject duplicate registration", async () => {
    const response = await request(app)
      .post("/api/auth/register")
      .send(testUser);

    expect(response.status).toBe(409);
    expect(response.body.success).toBe(false);
  });

  test("should reject invalid login credentials", async () => {
    const response = await request(app)
      .post("/api/auth/login")
      .send({
        email: testUser.email,
        password: "WrongPassword",
      });

    expect(response.status).toBe(401);
  });

  test("should return current user after login", async () => {
    const response = await authAgent.get("/api/auth/me");

    expect(response.status).toBe(200);
    expect(response.body.user.email).toBe(testUser.email);
  });

  test("should block unauthenticated task access", async () => {
    const response = await request(app).get("/api/tasks");

    expect(response.status).toBe(401);
  });
});

describe("Task CRUD API", () => {
  let taskId;

  test("should create, read, update and delete a task", async () => {
    // CREATE
    const createResponse = await authAgent
      .post("/api/tasks")
      .send({
        title: "Jest API Testing Task",
        description: "Test task CRUD operations",
        priority: "High",
        status: "Todo",
        dueDate: "2026-12-15",
        assignedTo: "Test User",
      });

    expect(createResponse.status).toBe(201);
    expect(createResponse.body.success).toBe(true);

    taskId = createResponse.body.data.id;

    expect(createResponse.body.data.title).toBe(
      "Jest API Testing Task"
    );

    // READ ALL
    const listResponse = await authAgent.get("/api/tasks");

    expect(listResponse.status).toBe(200);
    expect(listResponse.body.count).toBeGreaterThan(0);

    // READ SINGLE
    const readResponse = await authAgent.get(
      `/api/tasks/${taskId}`
    );

    expect(readResponse.status).toBe(200);
    expect(readResponse.body.data.id).toBe(taskId);

    // UPDATE
    const updateResponse = await authAgent
      .put(`/api/tasks/${taskId}`)
      .send({
        title: "Updated Jest Testing Task",
        status: "In Progress",
      });

    expect(updateResponse.status).toBe(200);
    expect(updateResponse.body.data.title).toBe(
      "Updated Jest Testing Task"
    );

    // DELETE
    const deleteResponse = await authAgent.delete(
      `/api/tasks/${taskId}`
    );

    expect(deleteResponse.status).toBe(200);
    expect(deleteResponse.body.success).toBe(true);

    // VERIFY DELETED
    const verifyResponse = await authAgent.get(
      `/api/tasks/${taskId}`
    );

    expect(verifyResponse.status).toBe(404);
  });

  test("should reject task creation without a title", async () => {
    const response = await authAgent
      .post("/api/tasks")
      .send({
        description: "Task without title",
      });

    expect(response.status).toBe(400);
  });
});
