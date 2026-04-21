import React, { useState, useEffect } from 'react';
import API_URL from '../config';
import {
  Box, Heading, VStack, HStack, Card, CardBody, CardHeader, Button, Text, Badge,
  Stat, StatLabel, StatNumber, StatHelpText, StatArrow, SimpleGrid,
  Icon, Flex, Progress, useToast, Center, Spinner
} from '@chakra-ui/react';
import {
  PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer
} from 'recharts';
import {
  FiUsers, FiFolder, FiTrendingUp, FiActivity, FiPlus, FiZap,
  FiBarChart, FiMessageSquare, FiArrowRight, FiUserPlus
}
  from 'react-icons/fi';

export default function Dashboard() {
  const [stats, setStats] = useState({
    employees: 0,
    projects: 0,
    optimizations: 0,
    successRate: 0
  });
  const [chartData, setChartData] = useState({ skills: [], priorities: [] });
  const [loading, setLoading] = useState(true);
  const toast = useToast();
  
  const COLORS = ['#FF6F0B', '#8B5CF6', '#10B981', '#3B82F6', '#EC4899'];

  useEffect(() => {
    fetchDashboardStats();
  }, []);

  const fetchDashboardStats = async () => {
    try {
      const [employeesRes, projectsRes, performanceRes] = await Promise.all([
        fetch(`${API_URL}/employees/`),
        fetch(`${API_URL}/projects/`),
        fetch(`${API_URL}/analytics/performance`)
      ]);

      const employees = await employeesRes.json();
      const projects = await projectsRes.json();
      const performance = await performanceRes.json();

      setStats({
        employees: employees.length || 0,
        projects: projects.length || 0,
        optimizations: performance.total_optimizations || 0,
        successRate: performance.optimization_success_rate || 0
      });

      // Aggregating Skills for Pie Chart
      const skillCounts = {};
      employees.forEach(emp => {
        (emp.skills || []).forEach(s => {
           let n = s.name.toUpperCase();
           if (n.length > 10) n = n.substring(0, 10) + '...';
           skillCounts[n] = (skillCounts[n] || 0) + 1;
        });
      });
      const skillsArray = Object.entries(skillCounts)
         .map(([name, count]) => ({ name, value: count }))
         .sort((a,b) => b.value - a.value).slice(0, 5); // top 5
         
      // Aggregating Priorities for Bar Chart
      const prioCounts = { high: 0, medium: 0, low: 0 };
      projects.forEach(p => {
         const prio = (p.priority || 'medium').toLowerCase();
         if (prioCounts[prio] !== undefined) prioCounts[prio] += 1;
         else prioCounts.medium += 1;
      });
      const prioArray = [
         { name: 'High', count: prioCounts.high },
         { name: 'Medium', count: prioCounts.medium },
         { name: 'Low', count: prioCounts.low }
      ];

      setChartData({ skills: skillsArray, priorities: prioArray });
    } catch (error) {
      console.error('Error fetching dashboard stats:', error);
      toast({
        title: "Error",
        description: "Failed to load dashboard statistics",
        status: "error",
        duration: 3000,
        isClosable: true,
      });
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    {
      title: 'Add Employee',
      description: 'Add a new team member',
      icon: FiUsers,
      color: 'blue',
      href: '/employees'
    },
    {
      title: 'Add My Profile',
      description: 'Join the employee directory',
      icon: FiUserPlus,
      color: 'pink',
      href: '/employees?add_me=true'
    },
    {
      title: 'Create Project',
      description: 'Start a new project',
      icon: FiFolder,
      color: 'green',
      href: '/create-project'
    },
    {
      title: 'Optimize Team',
      description: 'Generate optimal team',
      icon: FiZap,
      color: 'pueblo',
      href: '/optimize'
    },
    {
      title: 'View Analytics',
      description: 'Check performance metrics',
      icon: FiBarChart,
      color: 'purple',
      href: '/analytics'
    }
  ];


  return (
    <Box>
      {/* Header */}
      <VStack spacing={6} align="stretch">
        <Box
          p={{ base: 6, md: 10 }}
          borderRadius="2xl"
          bgGradient="linear(to-br, pueblo.500, pueblo.700)"
          color="white"
          boxShadow="xl"
          position="relative"
          overflow="hidden"
        >
          <Box position="relative" zIndex={1}>
            <Heading size="3xl" mb={4} fontWeight="800" letterSpacing="tight">
              Welcome to TeamOptimizer
            </Heading>
            <Text fontSize="xl" opacity={0.9} maxW="2xl" fontWeight="medium">
              Unleash the ultimate AI-powered team formation platform. Let objective data build your dream teams effortlessly.
            </Text>
          </Box>
          <Box
            position="absolute"
            top="-20%"
            right="-10%"
            width="50%"
            height="150%"
            bgGradient="radial(circle, whiteAlpha.300 0%, transparent 70%)"
            transform="rotate(15deg)"
            zIndex={0}
          />
        </Box>

        {/* Stats Grid */}
        <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing={6}>
          <Card>
            <CardBody>
              <Stat>
                <StatLabel color="gray.600" fontSize="sm" fontWeight="medium">
                  Total Employees
                </StatLabel>
                <StatNumber fontSize="3xl" color="blue.600" fontWeight="bold">
                  {loading ? '...' : stats.employees}
                </StatNumber>
                <StatHelpText color="green.500" fontSize="sm">
                  <StatArrow type="increase" />
                  12% from last month
                </StatHelpText>
              </Stat>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <Stat>
                <StatLabel color="gray.600" fontSize="sm" fontWeight="medium">
                  Active Projects
                </StatLabel>
                <StatNumber fontSize="3xl" color="green.600" fontWeight="bold">
                  {loading ? '...' : stats.projects}
                </StatNumber>
                <StatHelpText color="green.500" fontSize="sm">
                  <StatArrow type="increase" />
                  8% from last month
                </StatHelpText>
              </Stat>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <Stat>
                <StatLabel color="gray.600" fontSize="sm" fontWeight="medium">
                  Optimizations
                </StatLabel>
                <StatNumber fontSize="3xl" color="pueblo.600" fontWeight="bold">
                  {loading ? '...' : stats.optimizations}
                </StatNumber>
                <StatHelpText color="pueblo.500" fontSize="sm">
                  <StatArrow type="increase" />
                  15% from last month
                </StatHelpText>
              </Stat>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <Stat>
                <StatLabel color="gray.600" fontSize="sm" fontWeight="medium">
                  Success Rate
                </StatLabel>
                <StatNumber fontSize="3xl" color="purple.600" fontWeight="bold">
                  {loading ? '...' : `${stats.successRate}%`}
                </StatNumber>
                <StatHelpText color="purple.500" fontSize="sm">
                  <StatArrow type="increase" />
                  5% from last month
                </StatHelpText>
              </Stat>
            </CardBody>
          </Card>
        </SimpleGrid>

        {/* Quick Actions */}
        <Card>
          <CardHeader>
            <Heading size="md" color="gray.800">Quick Actions</Heading>
          </CardHeader>
          <CardBody>
            <SimpleGrid columns={{ base: 1, md: 2, lg: 4 }} spacing={4}>
              {quickActions.map((action, index) => (
                <Button
                  key={index}
                  as="a"
                  href={action.href}
                  variant="outline"
                  size="lg"
                  height="auto"
                  p={6}
                  flexDirection="column"
                  gap={3}
                  _hover={{
                    transform: "translateY(-2px)",
                    boxShadow: "lg",
                    borderColor: `${action.color}.500`,
                    color: `${action.color}.600`
                  }}
                  transition="all 0.2s"
                >
                  <Icon as={action.icon} boxSize={8} color={`${action.color}.500`} />
                  <VStack spacing={1}>
                    <Text fontWeight="semibold" fontSize="md">
                      {action.title}
                    </Text>
                    <Text fontSize="sm" color="gray.600" textAlign="center">
                      {action.description}
                    </Text>
                  </VStack>
                </Button>
              ))}
            </SimpleGrid>
          </CardBody>
        </Card>

        {/* Interactive Analytics Overview */}
        <SimpleGrid columns={{ base: 1, md: 2 }} spacing={6}>
          <Card>
            <CardHeader pb={0}>
              <Heading size="md" color="gray.800">Top 5 Employee Skills</Heading>
              <Text fontSize="sm" color="gray.500">Demographic of your workforce</Text>
            </CardHeader>
            <CardBody>
              {loading ? (
                <Center h="250px"><Spinner /></Center>
              ) : chartData.skills.length === 0 ? (
                <Center h="250px"><Text color="gray.500">No skills data available.</Text></Center>
              ) : (
                <Box h="250px" w="full">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={chartData.skills}
                        cx="50%"
                        cy="50%"
                        innerRadius={60}
                        outerRadius={90}
                        paddingAngle={5}
                        dataKey="value"
                      >
                        {chartData.skills.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <RechartsTooltip />
                    </PieChart>
                  </ResponsiveContainer>
                </Box>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardHeader pb={0}>
              <Heading size="md" color="gray.800">Projects by Priority</Heading>
              <Text fontSize="sm" color="gray.500">Current active workload</Text>
            </CardHeader>
            <CardBody>
              {loading ? (
                <Center h="250px"><Spinner /></Center>
              ) : chartData.priorities.some(p => p.count > 0) === false ? (
                <Center h="250px"><Text color="gray.500">No projects found.</Text></Center>
              ) : (
                <Box h="250px" w="full" pt={4}>
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={chartData.priorities}>
                      <CartesianGrid strokeDasharray="3 3" vertical={false} />
                      <XAxis dataKey="name" axisLine={false} tickLine={false} />
                      <YAxis allowDecimals={false} axisLine={false} tickLine={false} />
                      <RechartsTooltip cursor={{fill: 'transparent'}} />
                      <Bar dataKey="count" fill="#FF6F0B" radius={[4, 4, 0, 0]} barSize={40} />
                    </BarChart>
                  </ResponsiveContainer>
                </Box>
              )}
            </CardBody>
          </Card>
        </SimpleGrid>

        {/* Call to Action */}
        <Card bg="pueblo.50" border="1px solid" borderColor="pueblo.200">
          <CardBody>
            <HStack justify="space-between" align="center">
              <VStack align="flex-start" spacing={2}>
                <Heading size="md" color="pueblo.800">
                  Ready to optimize your team?
                </Heading>
                <Text color="pueblo.700">
                  Use our AI-powered optimization to create the perfect team for your next project.
                </Text>
              </VStack>
              <Button
                as="a"
                href="/optimize"
                colorScheme="pueblo"
                size="lg"
                rightIcon={<FiArrowRight />}
                _hover={{
                  transform: "translateY(-1px)",
                  boxShadow: "lg"
                }}
                transition="all 0.2s"
              >
                Start Optimization
              </Button>
            </HStack>
          </CardBody>
        </Card>
      </VStack>
    </Box>
  );
} 