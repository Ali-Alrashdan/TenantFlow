import { PrismaClient, MembershipRole, TaskStatus, TaskPriority, ActivityType } from '@prisma/client'
import * as bcrypt from 'bcrypt'

const prisma = new PrismaClient()

async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10)
}

async function main() {
  console.log('🌱 Seeding database with realistic demo data...')

  // ============================================================================
  // USERS
  // ============================================================================
  console.log('👥 Creating users...')

  const users = await Promise.all([
    prisma.user.upsert({
      where: { email: 'alice@acme.com' },
      update: {},
      create: {
        email: 'alice@acme.com',
        password: await hashPassword('password123'),
        firstName: 'Alice',
        lastName: 'Johnson',
        emailVerified: true,
      },
    }),
    prisma.user.upsert({
      where: { email: 'bob@acme.com' },
      update: {},
      create: {
        email: 'bob@acme.com',
        password: await hashPassword('password123'),
        firstName: 'Bob',
        lastName: 'Smith',
        emailVerified: true,
      },
    }),
    prisma.user.upsert({
      where: { email: 'carol@acme.com' },
      update: {},
      create: {
        email: 'carol@acme.com',
        password: await hashPassword('password123'),
        firstName: 'Carol',
        lastName: 'Williams',
        emailVerified: true,
      },
    }),
    prisma.user.upsert({
      where: { email: 'david@acme.com' },
      update: {},
      create: {
        email: 'david@acme.com',
        password: await hashPassword('password123'),
        firstName: 'David',
        lastName: 'Brown',
        emailVerified: true,
      },
    }),
    prisma.user.upsert({
      where: { email: 'eve@startup.io' },
      update: {},
      create: {
        email: 'eve@startup.io',
        password: await hashPassword('password123'),
        firstName: 'Eve',
        lastName: 'Davis',
        emailVerified: true,
      },
    }),
    prisma.user.upsert({
      where: { email: 'frank@startup.io' },
      update: {},
      create: {
        email: 'frank@startup.io',
        password: await hashPassword('password123'),
        firstName: 'Frank',
        lastName: 'Miller',
        emailVerified: true,
      },
    }),
    prisma.user.upsert({
      where: { email: 'grace@startup.io' },
      update: {},
      create: {
        email: 'grace@startup.io',
        password: await hashPassword('password123'),
        firstName: 'Grace',
        lastName: 'Taylor',
        emailVerified: true,
      },
    }),
  ])

  const [alice, bob, carol, david, eve, frank, grace] = users

  // ============================================================================
  // TENANTS
  // ============================================================================
  console.log('🏢 Creating tenants...')

  const acmeTenant = await prisma.tenant.upsert({
    where: { slug: 'acme-corp' },
    update: {},
    create: {
      name: 'ACME Corporation',
      slug: 'acme-corp',
      plan: 'pro',
    },
  })

  const startupTenant = await prisma.tenant.upsert({
    where: { slug: 'startup-io' },
    update: {},
    create: {
      name: 'StartupIO',
      slug: 'startup-io',
      plan: 'free',
    },
  })

  // ============================================================================
  // MEMBERSHIPS
  // ============================================================================
  console.log('👤 Creating memberships...')

  // ACME Corp memberships
  await Promise.all([
    prisma.membership.upsert({
      where: { userId_tenantId: { userId: alice.id, tenantId: acmeTenant.id } },
      update: {},
      create: {
        userId: alice.id,
        tenantId: acmeTenant.id,
        role: MembershipRole.OWNER,
      },
    }),
    prisma.membership.upsert({
      where: { userId_tenantId: { userId: bob.id, tenantId: acmeTenant.id } },
      update: {},
      create: {
        userId: bob.id,
        tenantId: acmeTenant.id,
        role: MembershipRole.ADMIN,
      },
    }),
    prisma.membership.upsert({
      where: { userId_tenantId: { userId: carol.id, tenantId: acmeTenant.id } },
      update: {},
      create: {
        userId: carol.id,
        tenantId: acmeTenant.id,
        role: MembershipRole.MEMBER,
      },
    }),
    prisma.membership.upsert({
      where: { userId_tenantId: { userId: david.id, tenantId: acmeTenant.id } },
      update: {},
      create: {
        userId: david.id,
        tenantId: acmeTenant.id,
        role: MembershipRole.VIEWER,
      },
    }),
    // StartupIO memberships
    prisma.membership.upsert({
      where: { userId_tenantId: { userId: eve.id, tenantId: startupTenant.id } },
      update: {},
      create: {
        userId: eve.id,
        tenantId: startupTenant.id,
        role: MembershipRole.OWNER,
      },
    }),
    prisma.membership.upsert({
      where: { userId_tenantId: { userId: frank.id, tenantId: startupTenant.id } },
      update: {},
      create: {
        userId: frank.id,
        tenantId: startupTenant.id,
        role: MembershipRole.ADMIN,
      },
    }),
    prisma.membership.upsert({
      where: { userId_tenantId: { userId: grace.id, tenantId: startupTenant.id } },
      update: {},
      create: {
        userId: grace.id,
        tenantId: startupTenant.id,
        role: MembershipRole.MEMBER,
      },
    }),
    // Cross-tenant: Alice also in StartupIO as MEMBER
    prisma.membership.upsert({
      where: { userId_tenantId: { userId: alice.id, tenantId: startupTenant.id } },
      update: {},
      create: {
        userId: alice.id,
        tenantId: startupTenant.id,
        role: MembershipRole.MEMBER,
      },
    }),
  ])

  // ============================================================================
  // PROJECTS - ACME CORP
  // ============================================================================
  console.log('📁 Creating projects...')

  const acmeProjects = await Promise.all([
    prisma.project.create({
      data: {
        tenantId: acmeTenant.id,
        name: 'Website Redesign 2024',
        description: 'Complete redesign of the marketing website with modern UI/UX',
        icon: '🎨',
        color: '#FF6B6B',
        status: 'active',
      },
    }),
    prisma.project.create({
      data: {
        tenantId: acmeTenant.id,
        name: 'Mobile App Development',
        description: 'Native iOS and Android apps for customer engagement',
        icon: '📱',
        color: '#4ECDC4',
        status: 'active',
      },
    }),
    prisma.project.create({
      data: {
        tenantId: acmeTenant.id,
        name: 'Backend API Refactor',
        description: 'Modernize and optimize the backend infrastructure',
        icon: '⚙️',
        color: '#45B7D1',
        status: 'active',
      },
    }),
    prisma.project.create({
      data: {
        tenantId: acmeTenant.id,
        name: 'Q2 Marketing Campaign',
        description: 'Launch new marketing initiatives for Q2',
        icon: '📢',
        color: '#FFA07A',
        status: 'active',
      },
    }),
  ])

  const [websiteProject, mobileProject, apiProject, marketingProject] = acmeProjects

  // ============================================================================
  // PROJECTS - STARTUP IO
  // ============================================================================

  const startupProjects = await Promise.all([
    prisma.project.create({
      data: {
        tenantId: startupTenant.id,
        name: 'MVP Launch',
        description: 'Build and launch the minimum viable product',
        icon: '🚀',
        color: '#FF6B6B',
        status: 'active',
      },
    }),
    prisma.project.create({
      data: {
        tenantId: startupTenant.id,
        name: 'User Onboarding Flow',
        description: 'Design and implement seamless onboarding experience',
        icon: '👋',
        color: '#4ECDC4',
        status: 'active',
      },
    }),
  ])

  const [mvpProject, onboardingProject] = startupProjects

  // ============================================================================
  // TASKS - WEBSITE REDESIGN
  // ============================================================================
  console.log('✅ Creating tasks...')

  const websiteTasks = await Promise.all([
    prisma.task.create({
      data: {
        tenantId: acmeTenant.id,
        projectId: websiteProject.id,
        title: 'Create design system documentation',
        description: 'Document all design tokens, components, and patterns for the new design system',
        status: TaskStatus.DONE,
        priority: TaskPriority.HIGH,
        assigneeId: carol.id,
        position: 0,
        dueDate: new Date('2024-03-15'),
      },
    }),
    prisma.task.create({
      data: {
        tenantId: acmeTenant.id,
        projectId: websiteProject.id,
        title: 'Design landing page mockups',
        description: 'Create high-fidelity mockups for the new landing page with A/B variants',
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.HIGH,
        assigneeId: carol.id,
        position: 1,
        dueDate: new Date('2024-03-20'),
      },
    }),
    prisma.task.create({
      data: {
        tenantId: acmeTenant.id,
        projectId: websiteProject.id,
        title: 'Implement responsive CSS framework',
        description: 'Set up Tailwind CSS with custom theme and responsive breakpoints',
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.HIGH,
        assigneeId: bob.id,
        position: 2,
        dueDate: new Date('2024-03-25'),
      },
    }),
    prisma.task.create({
      data: {
        tenantId: acmeTenant.id,
        projectId: websiteProject.id,
        title: 'Build React components library',
        description: 'Create reusable React components for all design system elements',
        status: TaskStatus.TODO,
        priority: TaskPriority.MEDIUM,
        assigneeId: bob.id,
        position: 3,
        dueDate: new Date('2024-04-01'),
      },
    }),
    prisma.task.create({
      data: {
        tenantId: acmeTenant.id,
        projectId: websiteProject.id,
        title: 'Set up analytics tracking',
        description: 'Implement Google Analytics and custom event tracking',
        status: TaskStatus.TODO,
        priority: TaskPriority.MEDIUM,
        position: 4,
        dueDate: new Date('2024-04-05'),
      },
    }),
    prisma.task.create({
      data: {
        tenantId: acmeTenant.id,
        projectId: websiteProject.id,
        title: 'Performance optimization',
        description: 'Optimize images, bundle size, and Core Web Vitals',
        status: TaskStatus.TODO,
        priority: TaskPriority.LOW,
        position: 5,
        dueDate: new Date('2024-04-10'),
      },
    }),
  ])

  // ============================================================================
  // TASKS - MOBILE APP
  // ============================================================================

  const mobileTasks = await Promise.all([
    prisma.task.create({
      data: {
        tenantId: acmeTenant.id,
        projectId: mobileProject.id,
        title: 'Set up authentication system',
        description: 'Implement OAuth2 with JWT tokens and refresh token rotation',
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.URGENT,
        assigneeId: bob.id,
        position: 0,
        dueDate: new Date('2024-03-10'),
      },
    }),
    prisma.task.create({
      data: {
        tenantId: acmeTenant.id,
        projectId: mobileProject.id,
        title: 'Design app UI mockups',
        description: 'Create mockups for all key user flows and screens',
        status: TaskStatus.DONE,
        priority: TaskPriority.HIGH,
        assigneeId: carol.id,
        position: 1,
        dueDate: new Date('2024-03-05'),
      },
    }),
    prisma.task.create({
      data: {
        tenantId: acmeTenant.id,
        projectId: mobileProject.id,
        title: 'Implement push notifications',
        description: 'Set up Firebase Cloud Messaging for iOS and Android',
        status: TaskStatus.TODO,
        priority: TaskPriority.HIGH,
        position: 2,
        dueDate: new Date('2024-03-30'),
      },
    }),
    prisma.task.create({
      data: {
        tenantId: acmeTenant.id,
        projectId: mobileProject.id,
        title: 'Build offline sync mechanism',
        description: 'Implement local caching and sync when connection is restored',
        status: TaskStatus.TODO,
        priority: TaskPriority.MEDIUM,
        position: 3,
        dueDate: new Date('2024-04-15'),
      },
    }),
  ])

  // ============================================================================
  // TASKS - API REFACTOR
  // ============================================================================

  const apiTasks = await Promise.all([
    prisma.task.create({
      data: {
        tenantId: acmeTenant.id,
        projectId: apiProject.id,
        title: 'Migrate to TypeScript',
        description: 'Convert all JavaScript files to TypeScript with strict mode',
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.HIGH,
        assigneeId: bob.id,
        position: 0,
        dueDate: new Date('2024-03-28'),
      },
    }),
    prisma.task.create({
      data: {
        tenantId: acmeTenant.id,
        projectId: apiProject.id,
        title: 'Implement database connection pooling',
        description: 'Set up PgBouncer for PostgreSQL connection management',
        status: TaskStatus.TODO,
        priority: TaskPriority.HIGH,
        position: 1,
        dueDate: new Date('2024-04-05'),
      },
    }),
    prisma.task.create({
      data: {
        tenantId: acmeTenant.id,
        projectId: apiProject.id,
        title: 'Add comprehensive API logging',
        description: 'Implement structured logging with Winston and ELK stack',
        status: TaskStatus.TODO,
        priority: TaskPriority.MEDIUM,
        position: 2,
        dueDate: new Date('2024-04-12'),
      },
    }),
  ])

  // ============================================================================
  // TASKS - MARKETING CAMPAIGN
  // ============================================================================

  const marketingTasks = await Promise.all([
    prisma.task.create({
      data: {
        tenantId: acmeTenant.id,
        projectId: marketingProject.id,
        title: 'Create email campaign templates',
        description: 'Design responsive email templates for the Q2 campaign',
        status: TaskStatus.DONE,
        priority: TaskPriority.HIGH,
        assigneeId: carol.id,
        position: 0,
        dueDate: new Date('2024-03-01'),
      },
    }),
    prisma.task.create({
      data: {
        tenantId: acmeTenant.id,
        projectId: marketingProject.id,
        title: 'Write marketing copy',
        description: 'Create compelling copy for all marketing materials',
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.HIGH,
        position: 1,
        dueDate: new Date('2024-03-15'),
      },
    }),
    prisma.task.create({
      data: {
        tenantId: acmeTenant.id,
        projectId: marketingProject.id,
        title: 'Schedule social media posts',
        description: 'Plan and schedule posts for Twitter, LinkedIn, and Instagram',
        status: TaskStatus.TODO,
        priority: TaskPriority.MEDIUM,
        position: 2,
        dueDate: new Date('2024-03-25'),
      },
    }),
  ])

  // ============================================================================
  // TASKS - STARTUP MVP
  // ============================================================================

  const mvpTasks = await Promise.all([
    prisma.task.create({
      data: {
        tenantId: startupTenant.id,
        projectId: mvpProject.id,
        title: 'Define core features',
        description: 'Finalize the list of features for the MVP release',
        status: TaskStatus.DONE,
        priority: TaskPriority.URGENT,
        assigneeId: eve.id,
        position: 0,
        dueDate: new Date('2024-02-28'),
      },
    }),
    prisma.task.create({
      data: {
        tenantId: startupTenant.id,
        projectId: mvpProject.id,
        title: 'Build user authentication',
        description: 'Implement signup, login, and password reset flows',
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.URGENT,
        assigneeId: frank.id,
        position: 1,
        dueDate: new Date('2024-03-15'),
      },
    }),
    prisma.task.create({
      data: {
        tenantId: startupTenant.id,
        projectId: mvpProject.id,
        title: 'Create dashboard UI',
        description: 'Build the main dashboard interface',
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.URGENT,
        assigneeId: grace.id,
        position: 2,
        dueDate: new Date('2024-03-20'),
      },
    }),
    prisma.task.create({
      data: {
        tenantId: startupTenant.id,
        projectId: mvpProject.id,
        title: 'Set up payment processing',
        description: 'Integrate Stripe for subscription management',
        status: TaskStatus.TODO,
        priority: TaskPriority.HIGH,
        position: 3,
        dueDate: new Date('2024-04-01'),
      },
    }),
  ])

  // ============================================================================
  // TASKS - STARTUP ONBOARDING
  // ============================================================================

  const onboardingTasks = await Promise.all([
    prisma.task.create({
      data: {
        tenantId: startupTenant.id,
        projectId: onboardingProject.id,
        title: 'Design onboarding flow',
        description: 'Create wireframes for the complete onboarding experience',
        status: TaskStatus.DONE,
        priority: TaskPriority.HIGH,
        assigneeId: grace.id,
        position: 0,
        dueDate: new Date('2024-03-01'),
      },
    }),
    prisma.task.create({
      data: {
        tenantId: startupTenant.id,
        projectId: onboardingProject.id,
        title: 'Implement tutorial system',
        description: 'Build interactive tutorials for new users',
        status: TaskStatus.IN_PROGRESS,
        priority: TaskPriority.HIGH,
        assigneeId: frank.id,
        position: 1,
        dueDate: new Date('2024-03-25'),
      },
    }),
    prisma.task.create({
      data: {
        tenantId: startupTenant.id,
        projectId: onboardingProject.id,
        title: 'Add progress tracking',
        description: 'Show users their progress through the onboarding steps',
        status: TaskStatus.TODO,
        priority: TaskPriority.MEDIUM,
        position: 2,
        dueDate: new Date('2024-04-05'),
      },
    }),
  ])

  // ============================================================================
  // TASK COMMENTS
  // ============================================================================
  console.log('💬 Creating task comments...')

  await Promise.all([
    prisma.taskComment.create({
      data: {
        taskId: websiteTasks[1].id,
        userId: carol.id,
        content: 'I\'ve started working on the mockups. Will have the first draft ready by EOD.',
      },
    }),
    prisma.taskComment.create({
      data: {
        taskId: websiteTasks[1].id,
        userId: alice.id,
        content: 'Great! Looking forward to seeing the designs. Let\'s sync up tomorrow morning.',
      },
    }),
    prisma.taskComment.create({
      data: {
        taskId: websiteTasks[2].id,
        userId: bob.id,
        content: 'Setting up Tailwind with custom theme. Should be done by end of week.',
      },
    }),
    prisma.taskComment.create({
      data: {
        taskId: mobileTasks[0].id,
        userId: bob.id,
        content: 'Working on OAuth2 implementation. Need to test with both iOS and Android.',
      },
    }),
    prisma.taskComment.create({
      data: {
        taskId: mobileTasks[0].id,
        userId: alice.id,
        content: 'Make sure to handle token refresh properly. This is critical for the app.',
      },
    }),
    prisma.taskComment.create({
      data: {
        taskId: mvpTasks[1].id,
        userId: frank.id,
        content: 'Authentication is almost done. Just need to add email verification.',
      },
    }),
    prisma.taskComment.create({
      data: {
        taskId: mvpTasks[1].id,
        userId: eve.id,
        content: 'Perfect! Let\'s make sure we have proper error handling for all edge cases.',
      },
    }),
    prisma.taskComment.create({
      data: {
        taskId: onboardingTasks[1].id,
        userId: frank.id,
        content: 'Tutorial system is coming along nicely. Added animations for better UX.',
      },
    }),
  ])

  // ============================================================================
  // TASK ACTIVITIES
  // ============================================================================
  console.log('📊 Creating task activities...')

  const now = new Date()

  await Promise.all([
    prisma.taskActivity.create({
      data: {
        tenantId: acmeTenant.id,
        taskId: websiteTasks[1].id,
        userId: carol.id,
        type: ActivityType.TASK_CREATED,
        createdAt: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.taskActivity.create({
      data: {
        tenantId: acmeTenant.id,
        taskId: websiteTasks[1].id,
        userId: carol.id,
        type: ActivityType.TASK_ASSIGNED,
        oldValue: null,
        newValue: carol.id,
        createdAt: new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.taskActivity.create({
      data: {
        tenantId: acmeTenant.id,
        taskId: websiteTasks[1].id,
        userId: carol.id,
        type: ActivityType.TASK_STATUS_CHANGED,
        oldValue: TaskStatus.TODO,
        newValue: TaskStatus.IN_PROGRESS,
        createdAt: new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.taskActivity.create({
      data: {
        tenantId: acmeTenant.id,
        taskId: websiteTasks[2].id,
        userId: bob.id,
        type: ActivityType.TASK_CREATED,
        createdAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.taskActivity.create({
      data: {
        tenantId: acmeTenant.id,
        taskId: websiteTasks[2].id,
        userId: bob.id,
        type: ActivityType.TASK_ASSIGNED,
        oldValue: null,
        newValue: bob.id,
        createdAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.taskActivity.create({
      data: {
        tenantId: acmeTenant.id,
        taskId: websiteTasks[2].id,
        userId: bob.id,
        type: ActivityType.TASK_STATUS_CHANGED,
        oldValue: TaskStatus.TODO,
        newValue: TaskStatus.IN_PROGRESS,
        createdAt: new Date(now.getTime() - 1 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.taskActivity.create({
      data: {
        tenantId: acmeTenant.id,
        taskId: mobileTasks[0].id,
        userId: bob.id,
        type: ActivityType.TASK_CREATED,
        createdAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.taskActivity.create({
      data: {
        tenantId: acmeTenant.id,
        taskId: mobileTasks[0].id,
        userId: bob.id,
        type: ActivityType.TASK_ASSIGNED,
        oldValue: null,
        newValue: bob.id,
        createdAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.taskActivity.create({
      data: {
        tenantId: acmeTenant.id,
        taskId: mobileTasks[0].id,
        userId: bob.id,
        type: ActivityType.TASK_STATUS_CHANGED,
        oldValue: TaskStatus.TODO,
        newValue: TaskStatus.IN_PROGRESS,
        createdAt: new Date(now.getTime() - 8 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.taskActivity.create({
      data: {
        tenantId: startupTenant.id,
        taskId: mvpTasks[1].id,
        userId: frank.id,
        type: ActivityType.TASK_CREATED,
        createdAt: new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.taskActivity.create({
      data: {
        tenantId: startupTenant.id,
        taskId: mvpTasks[1].id,
        userId: frank.id,
        type: ActivityType.TASK_ASSIGNED,
        oldValue: null,
        newValue: frank.id,
        createdAt: new Date(now.getTime() - 6 * 24 * 60 * 60 * 1000),
      },
    }),
    prisma.taskActivity.create({
      data: {
        tenantId: startupTenant.id,
        taskId: mvpTasks[1].id,
        userId: frank.id,
        type: ActivityType.TASK_STATUS_CHANGED,
        oldValue: TaskStatus.TODO,
        newValue: TaskStatus.IN_PROGRESS,
        createdAt: new Date(now.getTime() - 4 * 24 * 60 * 60 * 1000),
      },
    }),
  ])

  // ============================================================================
  // INVITATIONS
  // ============================================================================
  console.log('📧 Creating invitations...')

  const invitationToken1 = Buffer.from(`${acmeTenant.id}:pending@acme.com`).toString('base64')
  const invitationToken2 = Buffer.from(`${startupTenant.id}:contractor@startup.io`).toString('base64')

  await Promise.all([
    prisma.invitation.create({
      data: {
        tenantId: acmeTenant.id,
        email: 'pending@acme.com',
        role: MembershipRole.MEMBER,
        token: invitationToken1,
        expiresAt: new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000),
        invitedById: alice.id,
      },
    }),
    prisma.invitation.create({
      data: {
        tenantId: startupTenant.id,
        email: 'contractor@startup.io',
        role: MembershipRole.VIEWER,
        token: invitationToken2,
        expiresAt: new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000),
        invitedById: eve.id,
      },
    }),
  ])

  // ============================================================================
  // SUMMARY
  // ============================================================================
  console.log('\n✅ Database seeded successfully!\n')
  console.log('📊 Seed Summary:')
  console.log(`   • Tenants: 2 (ACME Corp, StartupIO)`)
  console.log(`   • Users: 7 (Alice, Bob, Carol, David, Eve, Frank, Grace)`)
  console.log(`   • Memberships: 8 (including cross-tenant)`)
  console.log(`   • Projects: 6 (4 ACME, 2 StartupIO)`)
  console.log(`   • Tasks: 20 (various statuses and priorities)`)
  console.log(`   • Comments: 8`)
  console.log(`   • Activities: 12`)
  console.log(`   • Invitations: 2`)
  console.log('\n🔐 Demo Credentials:')
  console.log(`   • Email: alice@acme.com | Password: password123 (ACME Owner)`)
  console.log(`   • Email: bob@acme.com | Password: password123 (ACME Admin)`)
  console.log(`   • Email: carol@acme.com | Password: password123 (ACME Member)`)
  console.log(`   • Email: david@acme.com | Password: password123 (ACME Viewer)`)
  console.log(`   • Email: eve@startup.io | Password: password123 (StartupIO Owner)`)
  console.log(`   • Email: frank@startup.io | Password: password123 (StartupIO Admin)`)
  console.log(`   • Email: grace@startup.io | Password: password123 (StartupIO Member)`)
  console.log('\n💡 Try logging in with alice@acme.com to explore ACME Corp!')
  console.log('   Or eve@startup.io to explore StartupIO!\n')
}

main()
  .catch((e) => {
    console.error('❌ Seed failed:', e)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
