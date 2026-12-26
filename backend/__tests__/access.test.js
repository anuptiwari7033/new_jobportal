// Run with: npm test
// Models are stubbed, so no database or Cloudinary account is needed.
import test, { mock } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";
import bcrypt from "bcryptjs";

process.env.SECRET_KEY = "test-secret";
process.env.NODE_ENV = "production";

const { Application } = await import("../models/application.model.js");
const { Company } = await import("../models/company.model.js");
const { Job } = await import("../models/job.model.js");
const { User } = await import("../models/user.model.js");
const { getApplicants, updateStatus } = await import("../controllers/application.controller.js");
const { updateCompany } = await import("../controllers/company.controller.js");
const { getAllJobs, postJob } = await import("../controllers/job.controller.js");
const { login, register } = await import("../controllers/user.controller.js");
const { default: isRecruiter } = await import("../middlewares/isRecruiter.js");
const { default: isAuthenticated } = await import("../middlewares/isAuthenticated.js");

const reply = () => ({
    code: 200, body: null, cookies: {}, headersSent: false,
    status(c) { this.code = c; return this; },
    json(b) { this.body = b; this.headersSent = true; return this; },
    cookie(n, v, o) { this.cookies[n] = o; return this; },
});

test.afterEach(() => mock.restoreAll());

test("only the recruiter who posted a job can see its applicants", async () => {
    mock.method(Job, "findById", () => ({ populate: async () => ({ created_by: "owner", applications: [] }) }));
    const other = reply(), owner = reply();
    await getApplicants({ id: "someone", params: { id: "j" } }, other);
    await getApplicants({ id: "owner", params: { id: "j" } }, owner);
    assert.equal(other.code, 403);
    assert.equal(owner.code, 200);
    assert.equal(owner.body.success, true);
});

test("only the recruiter who posted a job can change an application", async () => {
    const save = mock.fn(async () => {});
    mock.method(Application, "findOne", () => ({ populate: async () => ({ job: { created_by: "owner" }, save }) }));
    const other = reply(), owner = reply();
    await updateStatus({ id: "someone", params: { id: "a" }, body: { status: "Accepted" } }, other);
    assert.equal(other.code, 403);
    assert.equal(save.mock.callCount(), 0);
    await updateStatus({ id: "owner", params: { id: "a" }, body: { status: "Accepted" } }, owner);
    assert.equal(owner.code, 200);
    assert.equal(save.mock.callCount(), 1);
});

test("a company can be updated without a new logo, and only by its owner", async () => {
    const update = mock.method(Company, "findOneAndUpdate", async () => ({}));
    const res = reply();
    await updateCompany({ id: "owner", params: { id: "c" }, body: { name: "Acme" } }, res);
    assert.equal(res.code, 200);
    assert.deepEqual(update.mock.calls[0].arguments[0], { _id: "c", userId: "owner" });
    assert.equal("logo" in update.mock.calls[0].arguments[1], false);
});

test("the login cookie works across sites and is hidden from scripts", async () => {
    const password = await bcrypt.hash("pw", 4);
    mock.method(User, "findOne", async () => ({ _id: "u", role: "student", password, fullname: "A" }));
    const res = reply();
    await login({ body: { email: "a@b.c", password: "pw", role: "student" } }, res);
    assert.equal(res.code, 200);
    assert.equal(res.cookies.token.httpOnly, true);
    assert.equal(res.cookies.token.sameSite, "none");
    assert.equal(res.cookies.token.secure, true);
    assert.equal("password" in res.body.user, false);
});

test("signup works without a photo", async () => {
    mock.method(User, "findOne", async () => null);
    mock.method(User, "create", async () => ({}));
    const res = reply();
    await register({ body: { fullname: "A", email: "a@b.c", phoneNumber: 1, password: "pw", role: "student" } }, res);
    assert.equal(res.code, 201);
});

test("a search containing regex characters is treated as text", async () => {
    let query;
    mock.method(Job, "find", (q) => { query = q; return { populate: () => ({ sort: async () => [] }) }; });
    const res = reply();
    await getAllJobs({ query: { keyword: "c++" } }, res);
    assert.equal(res.code, 200);
    assert.ok(new RegExp(query.$or[0].title.$regex, "i").test("Senior C++ developer"));
});

test("failures always get a response instead of hanging", async () => {
    mock.method(console, "error", () => {});
    mock.method(User, "findOne", async () => { throw new Error("db down"); });
    const res = reply();
    await login({ body: { email: "a", password: "b", role: "student" } }, res);
    assert.equal(res.code, 500);
    const expired = reply(), next = mock.fn();
    await isAuthenticated({ cookies: { token: jwt.sign({ userId: "u" }, "wrong") } }, expired, next);
    assert.equal(expired.code, 401);
    assert.equal(next.mock.callCount(), 0);
});

test("students cannot use recruiter routes", async () => {
    let role = "student";
    mock.method(User, "findById", () => ({ select: async () => ({ role }) }));
    const res = reply(), next = mock.fn();
    await isRecruiter({ id: "u" }, res, next);
    assert.equal(res.code, 403);
    assert.equal(next.mock.callCount(), 0);
    role = "recruiter";
    await isRecruiter({ id: "u" }, reply(), next);
    assert.equal(next.mock.callCount(), 1);
});

test("a recruiter cannot post a job for someone else's company", async () => {
    mock.method(Company, "exists", async (q) => q.userId === "owner");
    const create = mock.method(Job, "create", async () => ({}));
    const body = { title: "t", description: "d", requirements: "a,b", salary: 1, location: "l", jobType: "j", experience: 1, position: 1, companyId: "c" };
    const other = reply(), owner = reply();
    await postJob({ id: "someone", body }, other);
    assert.equal(other.code, 403);
    assert.equal(create.mock.callCount(), 0);
    await postJob({ id: "owner", body }, owner);
    assert.equal(owner.code, 201);
});
