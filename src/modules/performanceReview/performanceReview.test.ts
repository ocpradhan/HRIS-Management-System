import request from "supertest";
import jwt from "jsonwebtoken";
import app from "../../app.js";
import { db } from "../../config/db.js";

describe("Performance Review Controller Integration Tests", () => {
  let testDBAdmin: any;
  let testDBDirectManager: any;
  let testDBNotDirectManager: any;
  let testDBEmployee: any;
  let testDBEmployeeReview: any;
  let testDBReviewingEmployee: any;

  let testDBAdminToken: string;
  let testDBDirectManagerToken: string;
  let testDBNotDirectManagerToken: string;
  let testDBEmployeeToken: string;
  let testDBReviewingEmployeeToken: string;

  let testNonAdminToken: string;
  let testNonManagerToken: string;
  let testNonEmployeeToken: string;

  let existingReview: any;
  let existingReview2: any;
  let existingReview3: any;

  const nonExistentId: string = "00000000-0000-0000-0000-000000000000";

  const secret = process.env.JWT_SECRET || "test_super_secret_jwt_key_123";

  beforeAll(async () => {
    testDBAdmin = await db.user.create({
      data: {
        email: "testDBAdmin@test.com",
        password: "testDBAdmin",
        role: "HR_ADMIN",
        employee: {
          create: {
            firstName: "Test",
            lastName: "DBAdmin",
          },
        },
      },
      include: {
        employee: true,
      },
    });

    testDBAdminToken = jwt.sign(
      {
        userId: testDBAdmin?.id,
        role: testDBAdmin?.role,
      },
      secret,
      { expiresIn: "1h" },
    );

    testDBDirectManager = await db.user.create({
      data: {
        email: "testDBDirectManager@test.com",
        password: "testDBDirectManager",
        role: "MANAGER",
        employee: {
          create: {
            firstName: "TestDB",
            lastName: "Direct Manager",
          },
        },
      },
      include: {
        employee: true,
      },
    });

    testDBDirectManagerToken = jwt.sign(
      {
        userId: testDBDirectManager?.id,
        role: testDBDirectManager?.role,
      },
      secret,
      { expiresIn: "1h" },
    );

    testDBNotDirectManager = await db.user.create({
      data: {
        email: "testDBNotDirectManager@test.com",
        password: "testDBNotDirectManager",
        role: "MANAGER",
        employee: {
          create: {
            firstName: "TestDB",
            lastName: "Not Direct Manager",
          },
        },
      },
      include: {
        employee: true,
      },
    });

    testDBNotDirectManagerToken = jwt.sign(
      {
        userId: testDBNotDirectManager?.id,
        role: testDBNotDirectManager?.role,
      },
      secret,
      { expiresIn: "1h" },
    );

    testDBEmployee = await db.user.create({
      data: {
        email: "testDBEmployee@test.com",
        password: "testDBEmployee",
        role: "EMPLOYEE",
        employee: {
          create: {
            firstName: "TestDB",
            lastName: "Employee",
            manager: {
              connect: { id: testDBDirectManager?.employee?.id },
            },
          },
        },
      },
      include: {
        employee: true,
      },
    });

    testDBEmployeeToken = jwt.sign(
      { userId: testDBEmployee?.id, role: testDBEmployee?.role },
      secret,
      { expiresIn: "1h" },
    );

    testDBReviewingEmployee = await db.user.create({
      data: {
        email: "testDBReviewingEmployee@test.com",
        password: "testDBReviewingEmployee",
        role: "EMPLOYEE",
        employee: {
          create: {
            firstName: "TestDB",
            lastName: "Reviewing Employee",
          },
        },
      },
      include: {
        employee: true,
      },
    });

    testDBReviewingEmployeeToken = jwt.sign(
      {
        userId: testDBReviewingEmployee?.id,
        role: testDBReviewingEmployee?.role,
      },
      secret,
      { expiresIn: "1h" },
    );

    testDBEmployeeReview = await db.user.create({
      data: {
        email: "testDBEmployeeReview@test.com",
        password: "testDBEmployeeReview",
        role: "EMPLOYEE",
        employee: {
          create: {
            firstName: "TestDB Review",
            lastName: "Employee",
            manager: {
              connect: { id: testDBDirectManager?.employee?.id },
            },
          },
        },
      },
      include: {
        employee: true,
      },
    });

    existingReview = await db.performanceReview.create({
      data: {
        rating: 2,
        year: 2026,
        period: "Q2",
        strengths: "Strong technical execution",
        improvements: "More cross-team communication",
        comments: "Great quarter overall",
        reviewerId: testDBDirectManager?.employee?.id,
        employeeId: testDBEmployee?.employee?.id,
      },
    });

    existingReview2 = await db.performanceReview.create({
      data: {
        rating: 3,
        year: 2025,
        period: "Q2",
        strengths: "Strong technical execution",
        improvements: "More cross-team communication",
        comments: "Great quarter overall",
        reviewerId: testDBDirectManager?.employee?.id,
        employeeId: testDBEmployee?.employee?.id,
      },
    });

    existingReview3 = await db.performanceReview.create({
      data: {
        rating: 4,
        year: 2024,
        period: "Q2",
        strengths: "Strong technical execution",
        improvements: "More cross-team communication",
        comments: "Great quarter overall",
        reviewerId: testDBDirectManager?.employee?.id,
        employeeId: testDBEmployee?.employee?.id,
      },
    });

    testNonAdminToken = jwt.sign(
      {
        userId: "mock-test-non-admin-id",
        role: "HR_ADMIN",
      },
      secret,
      { expiresIn: "1h" },
    );

    testNonManagerToken = jwt.sign(
      {
        userId: "mock-test-non-manager-id",
        role: "MANAGER",
      },
      secret,
      { expiresIn: "1h" },
    );

    testNonEmployeeToken = jwt.sign(
      {
        userId: "mock-test-non-employee-id",
        role: "EMPLOYEE",
      },
      secret,
      { expiresIn: "1h" },
    );
  });

  afterAll(async () => {
    await db.performanceReview.deleteMany({});
    await db.user.deleteMany({});

    await db.$disconnect();
  });

  // ==========================================
  // CONTROLLER 1: createReview
  // ==========================================
  describe("POST /api/performance", () => {
    const validBasePayload = {
      rating: 2,
      year: 2026,
      period: "Q2",
      strengths: "Strong technical execution",
      improvements: "More cross-team communication",
      comments: "Great quarter overall",
    };

    const ratingScenarios = [
      {
        testCase: "is missing",
        payload: { ...validBasePayload, rating: undefined },
      },
      { testCase: "is null", payload: { ...validBasePayload, rating: null } },
      {
        testCase: "is not a number",
        payload: { ...validBasePayload, rating: "5" },
      },
      { testCase: "is negative", payload: { ...validBasePayload, rating: -1 } },
      {
        testCase: "is less than 1",
        payload: { ...validBasePayload, rating: 0 },
      },
      {
        testCase: "is greater than 5",
        payload: { ...validBasePayload, rating: 6 },
      },
    ] as const;

    it.each(ratingScenarios)(
      "should return 400 if Rating \$testCase",
      async ({ payload }) => {
        const response = await request(app)
          .post("/api/performance")
          .set("Authorization", `Bearer ${testNonAdminToken}`)
          .send(payload);

        expect(response.status).toBe(400);
        expect(response.body.message).toBe(
          "Rating must be a number and must be between 1 to 5",
        );
      },
    );

    const yearScenarios = [
      {
        testCase: "is missing",
        payload: { ...validBasePayload, year: undefined },
      },
      { testCase: "is null", payload: { ...validBasePayload, year: null } },
      {
        testCase: "is not a number",
        payload: { ...validBasePayload, year: "2026" },
      },
      {
        testCase: "is greater than the current Year",
        payload: { ...validBasePayload, year: 2027 },
      },
    ] as const;

    it.each(yearScenarios)(
      "should return 400 if Year \$testCase",
      async ({ payload }) => {
        const response = await request(app)
          .post("/api/performance")
          .set("Authorization", `Bearer ${testNonAdminToken}`)
          .send(payload);

        expect(response.status).toBe(400);
        expect(response.body.message).toBe(
          "Year must be a number and maximum year should be the upto the current year",
        );
      },
    );

    const periodScenarios = [
      {
        testCase: "is missing",
        payload: {
          ...validBasePayload,
          period: undefined,
        },
      },
      {
        testCase: "is not a string",
        payload: {
          ...validBasePayload,
          period: 100,
        },
      },
      {
        testCase: "is not valid",
        payload: {
          ...validBasePayload,
          period: "Q5",
        },
      },
    ] as const;

    it.each(periodScenarios)(
      "should return 400 if Period \$testCase",
      async ({ payload }) => {
        const response = await request(app)
          .post("/api/performance")
          .set("Authorization", `Bearer ${testNonAdminToken}`)
          .send(payload);

        expect(response.status).toBe(400);
        expect(response.body.message).toBe("Invalid period specified.");
      },
    );

    const remainingFieldScenarios = [
      {
        fieldName: "Strengths",
        testCase: "is missing",
        payload: { ...validBasePayload, strengths: undefined },
      },
      {
        fieldName: "Strengths",
        testCase: "is not a string",
        payload: { ...validBasePayload, strengths: 6 },
      },
      {
        fieldName: "Improvements",
        testCase: "is missing",
        payload: { ...validBasePayload, improvements: undefined },
      },
      {
        fieldName: "Improvements",
        testCase: "is not a string",
        payload: { ...validBasePayload, improvements: 6 },
      },
      {
        fieldName: "Comments",
        testCase: "is missing",
        payload: { ...validBasePayload, comments: undefined },
      },
      {
        fieldName: "Comments",
        testCase: "is not a string",
        payload: { ...validBasePayload, comments: 6 },
      },
    ] as const;

    it.each(remainingFieldScenarios)(
      "should return 400 if \$fieldName \$testCase",
      async ({ fieldName, payload }) => {
        const response = await request(app)
          .post("/api/performance")
          .set("Authorization", `Bearer ${testNonAdminToken}`)
          .send(payload);

        expect(response.status).toBe(400);
        expect(response.body.message).toBe(`${fieldName} must be a string`);
      },
    );

    it("should return 404 Reviewer profile not found", async () => {
      const response = await request(app)
        .post("/api/performance")
        .set("Authorization", `Bearer ${testNonAdminToken}`)
        .send(validBasePayload);

      expect(response.status).toBe(404);
      expect(response.body.message).toBe("Reviewer profile not found");
    });

    it("should return 404 Target employee doesn't exist", async () => {
      const response = await request(app)
        .post("/api/performance")
        .set("Authorization", `Bearer ${testDBAdminToken}`)
        .send({ ...validBasePayload, employeeId: nonExistentId });

      expect(response.status).toBe(404);
      expect(response.body.message).toBe("Target Employee doesn't exist");
    });

    const disAllowedUsers = [
      { role: "EMPLOYEE", getToken: () => testDBReviewingEmployeeToken },
      {
        role: "NOT DIRECT MANAGER",
        getToken: () => testDBNotDirectManagerToken,
      },
    ];

    it.each(disAllowedUsers)(
      "should return 403 Forbidden if \$role tries to submit reviews",
      async ({ getToken }) => {
        const response = await request(app)
          .post("/api/performance")
          .set("Authorization", `Bearer ${getToken()}`)
          .send({
            ...validBasePayload,
            employeeId: testDBEmployee?.employee?.id,
          });

        expect(response.status).toBe(403);
        expect(response.body.message).toBe(
          "Forbidden. Only HR Admins or the direct manager can submit reviews.",
        );
      },
    );

    it("should return 400 if a user is trying to review himself", async () => {
      const response = await request(app)
        .post("/api/performance")
        .set("Authorization", `Bearer ${testDBAdminToken}`)
        .send({
          ...validBasePayload,
          employeeId: testDBAdmin?.employee?.id,
        });

      expect(response.status).toBe(400);
      expect(response.body.message).toBe(
        "You cannot submit a performance review for yourself.",
      );
    });

    const existingReviewScenarios = [
      {
        role: "HR_ADMIN",
        getToken: () => testDBAdminToken,
      },
      { role: "DIRECT MANAGER", getToken: () => testDBDirectManagerToken },
    ] as const;

    it.each(existingReviewScenarios)(
      "should return 409 if Review for the employee already exists if been submitted by \$role.",
      async ({ getToken }) => {
        const response = await request(app)
          .post("/api/performance")
          .set("Authorization", `Bearer ${getToken()}`)
          .send({
            ...validBasePayload,
            employeeId: testDBEmployee?.employee?.id,
          });

        expect(response.status).toBe(409);
        expect(response.body.message).toBe(
          "Review for the employee already exists",
        );
      },
    );

    describe("Authorized role creation scenarios", () => {
      beforeEach(async () => {
        await db.performanceReview.deleteMany({
          where: { employeeId: testDBEmployeeReview?.employee?.id },
        });
      });

      const successfulReviewScenarios = [
        {
          role: "HR_ADMIN",
          getToken: () => testDBAdminToken,
          getReviwerId: () => testDBAdmin?.employee?.id,
        },
        {
          role: "DIRECT MANAGER",
          getToken: () => testDBDirectManagerToken,
          getReviwerId: () => testDBDirectManager?.employee?.id,
        },
      ] as const;

      it.each(successfulReviewScenarios)(
        "should return 201 if performance review created successfully by \$role",
        async ({ getToken, getReviwerId }) => {
          const { id: employeeId } = testDBEmployeeReview?.employee;
          const { period, year, rating, strengths, improvements, comments } =
            validBasePayload;

          const response = await request(app)
            .post("/api/performance")
            .set("Authorization", `Bearer ${getToken()}`)
            .send({
              ...validBasePayload,
              employeeId,
            });

          expect(response.status).toBe(201);
          expect(response.body.message).toBe(
            "Performance Review created successfully",
          );

          const savedPerformanceReview = await db.performanceReview.findFirst({
            where: { employeeId },
          });

          expect(savedPerformanceReview).toMatchObject({
            id: expect.any(String),
            employeeId,
            reviewerId: getReviwerId(),
            period,
            year,
            rating,
            strengths,
            improvements,
            comments,
            createdAt: expect.any(Date),
            updatedAt: expect.any(Date),
          });
        },
      );
    });
  });

  // ==========================================
  // CONTROLLER 2: getEmployeeReviews
  // ==========================================
  describe("GET /api/performance", () => {
    const employeeNotFoundScenarios = [
      { role: "MANAGER", getToken: () => testNonManagerToken },
      { role: "EMPLOYEE", getToken: () => testNonEmployeeToken },
    ] as const;

    it.each(employeeNotFoundScenarios)(
      "should return 404 if Employee profile not found for \$role",
      async ({ getToken }) => {
        const response = await request(app)
          .get("/api/performance")
          .set("Authorization", `Bearer ${getToken()}`);

        expect(response.status).toBe(404);
        expect(response.body.message).toBe("Employee profile not found");
      },
    );

    const testCasesForFilter = [
      {
        name: "only employeeId is provided",
        getQuery: () => ({
          employeeId: testDBEmployee?.employee?.id,
        }),
        validate: (rec: any) => {
          expect(rec.employeeId).toBe(testDBEmployee?.employee?.id);
        },
      },
      {
        name: "only year is provided",
        getQuery: () => ({
          year: 2026,
        }),
        validate: (rec: any) => {
          expect(rec.year).toBe(2026);
        },
      },
      {
        name: "only period is provided",
        getQuery: () => ({
          period: "Q2",
        }),
        validate: (rec: any) => {
          expect(rec.period).toBe("Q2");
        },
      },
      {
        name: "only rating is provided",
        getQuery: () => ({
          rating: 2,
        }),
        validate: (rec: any) => {
          expect(rec.rating).toBe(2);
        },
      },
      {
        name: "all terms are provided",
        getQuery: () => ({
          employeeId: testDBEmployee?.employee?.id,
          year: 2026,
          period: "Q2",
          rating: 2,
        }),
        validate: (rec: any) => {
          expect(rec.employeeId).toBe(testDBEmployee?.employee?.id);
          expect(rec.year).toBe(2026);
          expect(rec.period).toBe("Q2");
          expect(rec.rating).toBe(2);
        },
      },
    ] as const;

    it.each(testCasesForFilter)(
      "should return 200 and filter records correctly \$name",
      async ({ getQuery, validate }) => {
        const response = await request(app)
          .get("/api/performance")
          .query(getQuery())
          .set("Authorization", `Bearer ${testNonAdminToken}`);

        expect(response.status).toBe(200);
        expect(response.body.message).toBe("Reviews retrieved successfully.");

        expect(response.body.meta).toMatchObject({
          totalItems: expect.any(Number),
          totalPages: expect.any(Number),
          currentPage: expect.any(Number),
          itemsPerPage: expect.any(Number),
          hasNextPage: expect.any(Boolean),
          hasPrevPage: expect.any(Boolean),
        });

        expect(Array.isArray(response.body.employeeReviews)).toBe(true);

        if (response.body.employeeReviews.length > 0) {
          expect(response.body.employeeReviews).toEqual(
            expect.arrayContaining([
              expect.objectContaining({
                id: expect.any(String),
                employeeId: expect.any(String),
                reviewerId: expect.any(String),
                period: expect.any(String),
                year: expect.any(Number),
                rating: expect.any(Number),
                strengths: expect.any(String),
                improvements: expect.any(String),
                comments: expect.any(String),
                createdAt: expect.any(String),
                updatedAt: expect.any(String),
              }),
            ]),
          );
        }

        response.body.employeeReviews.forEach((rec: any) => validate(rec));
      },
    );

    it("should return 200 and retrieve performance reviews requests if there are no query params", async () => {
      const response = await request(app)
        .get("/api/performance")
        .set("Authorization", `Bearer ${testNonAdminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.message).toBe("Reviews retrieved successfully.");

      expect(response.body.meta).toMatchObject({
        totalItems: expect.any(Number),
        totalPages: expect.any(Number),
        currentPage: expect.any(Number),
        itemsPerPage: expect.any(Number),
        hasNextPage: expect.any(Boolean),
        hasPrevPage: expect.any(Boolean),
      });

      expect(Array.isArray(response.body.employeeReviews)).toBe(true);

      if (response.body.employeeReviews.length > 0) {
        expect(response.body.employeeReviews).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              id: expect.any(String),
              employeeId: expect.any(String),
              reviewerId: expect.any(String),
              period: expect.any(String),
              year: expect.any(Number),
              rating: expect.any(Number),
              strengths: expect.any(String),
              improvements: expect.any(String),
              comments: expect.any(String),
              createdAt: expect.any(String),
              updatedAt: expect.any(String),
            }),
          ]),
        );
      }
    });

    const listAccessScenarios = [
      { role: "HR_ADMIN", getToken: () => testDBAdminToken },
      { role: "DIRECT MANAGER", getToken: () => testDBDirectManagerToken },
      { role: "EMPLOYEE", getToken: () => testDBEmployeeToken },
    ] as const;

    it.each(listAccessScenarios)(
      "should return 200 and access performance reviews list if the user is \$role",
      async ({ getToken }) => {
        const response = await request(app)
          .get("/api/performance")
          .set("Authorization", `Bearer ${getToken()}`);

        expect(response.status).toBe(200);
        expect(response.body.message).toBe("Reviews retrieved successfully.");

        expect(response.body.meta).toMatchObject({
          totalItems: expect.any(Number),
          totalPages: expect.any(Number),
          currentPage: expect.any(Number),
          itemsPerPage: expect.any(Number),
          hasNextPage: expect.any(Boolean),
          hasPrevPage: expect.any(Boolean),
        });

        expect(Array.isArray(response.body.employeeReviews)).toBe(true);

        if (response.body.employeeReviews.length > 0) {
          expect(response.body.employeeReviews).toEqual(
            expect.arrayContaining([
              expect.objectContaining({
                id: expect.any(String),
                employeeId: expect.any(String),
                reviewerId: expect.any(String),
                period: expect.any(String),
                year: expect.any(Number),
                rating: expect.any(Number),
                strengths: expect.any(String),
                improvements: expect.any(String),
                comments: expect.any(String),
                createdAt: expect.any(String),
                updatedAt: expect.any(String),
              }),
            ]),
          );
        }
      },
    );

    const paginationScenarios = [
      { page: 1, limit: 1, hasPrev: false, hasNext: true, name: "first page" },
      { page: 2, limit: 1, hasPrev: true, hasNext: true, name: "middle page" },
      { page: 3, limit: 1, hasPrev: true, hasNext: true, name: "third page" },
      { page: 4, limit: 1, hasPrev: true, hasNext: false, name: "last page" },
    ] as const;

    it.each(paginationScenarios)(
      "should return 200 and handle pagination flags correctly on the \$name",
      async ({ page, limit, hasPrev, hasNext }) => {
        const response = await request(app)
          .get("/api/performance")
          .query({ page, limit })
          .set("Authorization", `Bearer ${testDBAdminToken}`);

        expect(response.status).toBe(200);
        expect(response.body.message).toBe("Reviews retrieved successfully.");

        expect(response.body.meta).toMatchObject({
          totalItems: 4,
          totalPages: 4,
          currentPage: page,
          itemsPerPage: limit,
          hasPrevPage: hasPrev,
          hasNextPage: hasNext,
        });

        expect(response.body.employeeReviews.length).toBe(1);

        expect(response.body.employeeReviews).toEqual(
          expect.arrayContaining([
            expect.objectContaining({
              id: expect.any(String),
              employeeId: expect.any(String),
              reviewerId: expect.any(String),
              period: expect.any(String),
              year: expect.any(Number),
              rating: expect.any(Number),
              strengths: expect.any(String),
              improvements: expect.any(String),
              comments: expect.any(String),
              createdAt: expect.any(String),
              updatedAt: expect.any(String),
            }),
          ]),
        );
      },
    );
  });

  // ==========================================
  // CONTROLLER 3: getPerformanceSummary
  // ==========================================
  describe("GET /api/performance/summary/:employeeId", () => {
    it("should return 404 if employee profile not found", async () => {
      const response = await request(app)
        .get(`/api/performance/summary/${nonExistentId}`)
        .set("Authorization", `Bearer ${testDBAdminToken}`);

      expect(response.status).toBe(404);
      expect(response.body.message).toBe(
        "Invalid or Employee profile not found.",
      );
    });

    it("should return 200 if Employee Review Summary retrieved successfully", async () => {
      const response = await request(app)
        .get(`/api/performance/summary/${testDBEmployee?.employee?.id}`)
        .set("Authorization", `Bearer ${testDBAdminToken}`);

      expect(response.status).toBe(200);
      expect(response.body.message).toBe(
        "Employee Review Summary retrieved successfully",
      );

      expect(response.body.summary).toMatchObject({
        _avg: {
          rating: 3,
        },
        _count: {
          id: 3,
        },
      });
    });
  });
});
